import sys
import os
import json
import argparse
import time
from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

# PyTorch imports
import torch
import torch.nn.functional as F
from torch import nn
import timm
from timm.data import resolve_model_data_config
from torchvision import transforms

# Face detection - using OpenCV for simplicity and no external API dependency
import cv2

# Constants
CLASS_NAMES = [
    "fake_mannequin",
    "fake_mask", 
    "fake_printed",
    "fake_screen",
    "fake_unknown",
    "realperson"
]

LABEL_MAP = {
    "fake_mannequin": "Fake Mannequin",
    "fake_mask": "Fake Mask",
    "fake_printed": "Fake Printed",
    "fake_screen": "Fake Screen",
    "fake_unknown": "Fake Unknown",
    "realperson": "Real Person"
}

CLASS_COLORS = {
    "fake_mannequin": "#FF6B6B",
    "fake_mask": "#4ECDC4",
    "fake_printed": "#45B7D1",
    "fake_screen": "#96CEB4",
    "fake_unknown": "#FFEAA7",
    "realperson": "#6C5CE7"
}

# Use smaller image size for faster inference
IMAGE_SIZE = 320  # Keep 320 for accuracy but can try 224

# Model cache - load once, reuse
_model_cache = {}

def get_device():
    """Get optimal device"""
    if torch.cuda.is_available():
        return torch.device("cuda")
    # Try MPS (Apple Silicon)
    try:
        if torch.backends.mps.is_available():
            return torch.device("mps")
    except:
        pass
    return torch.device("cpu")

# Model architecture matching the notebook exactly
class MultiSampleDropoutLinearHead(nn.Module):
    def __init__(self, input_dim: int, num_classes: int, dropout_p: float, samples: int):
        super().__init__()
        self.norm = nn.LayerNorm(input_dim)
        self.dropout = nn.Dropout(dropout_p)
        self.fc = nn.Linear(input_dim, num_classes)
        self.samples = samples

    def forward(self, features: torch.Tensor) -> torch.Tensor:
        features = self.norm(features)
        logits = [self.fc(self.dropout(features)) for _ in range(self.samples)]
        return torch.stack(logits, dim=0).mean(dim=0)

class DINOHeadSearchModel(nn.Module):
    def __init__(self, backbone_name, num_classes, image_size=320, feature_dropout_p=0.1, 
                 head_name="msd_linear", hidden_dim=1024, head_dropout_p=0.25, 
                 msd_samples=5, use_grad_checkpointing=False):
        super().__init__()
        self.backbone = timm.create_model(
            backbone_name, pretrained=False, num_classes=0, global_pool="", img_size=image_size
        )
        
        # Disable fused attention (from notebook)
        for module in self.backbone.modules():
            if hasattr(module, "fused_attn"):
                module.fused_attn = False
        
        if use_grad_checkpointing and hasattr(self.backbone, "set_grad_checkpointing"):
            self.backbone.set_grad_checkpointing(True)
        
        self.feature_dropout = nn.Dropout(feature_dropout_p)
        
        # Feature dimension = backbone.num_features * 2 (CLS + patch mean)
        feature_dim = self.backbone.num_features * 2
        
        if head_name == "msd_linear":
            self.head = MultiSampleDropoutLinearHead(feature_dim, num_classes, head_dropout_p, msd_samples)
        else:
            raise ValueError(f"Unsupported head_name for this checkpoint: {head_name}")
        
        self.head_name = head_name

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        feats = self.backbone(x)
        cls_token = feats[:, 0, :]
        patch_mean = feats[:, 1:, :].mean(dim=1)
        features = self.feature_dropout(torch.cat([cls_token, patch_mean], dim=1))
        return self.head(features)

def load_model(checkpoint_path, device):
    """Load model with caching and optimization"""
    cache_key = f"{checkpoint_path}_{device}_{IMAGE_SIZE}"
    
    if cache_key in _model_cache:
        return _model_cache[cache_key]
    
    model = DINOHeadSearchModel(
        backbone_name="vit_large_patch16_dinov3",
        num_classes=len(CLASS_NAMES),
        image_size=IMAGE_SIZE,
        feature_dropout_p=0.10,
        head_name="msd_linear",
        hidden_dim=1024,
        head_dropout_p=0.25,
        msd_samples=5,
        use_grad_checkpointing=False
    )
    
    state_dict = torch.load(checkpoint_path, map_location=device, weights_only=False)
    model.load_state_dict(state_dict)
    model.eval()
    
    # Optimize for inference
    if hasattr(torch, 'compile') and device.type == 'cuda':
        # torch.compile only for CUDA in newer PyTorch
        try:
            model = torch.compile(model, mode='reduce-overhead')
        except:
            pass
    
    # Use half precision for faster inference on GPU
    if device.type == 'cuda':
        model = model.half()
    
    model.to(device)
    
    # Cache model
    _model_cache[cache_key] = model
    
    return model

def detect_faces(image_path):
    """Detect faces using OpenCV Haar Cascade"""
    image = cv2.imread(image_path)
    if image is None:
        return []
    
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # Load Haar Cascade
    cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    face_cascade = cv2.CascadeClassifier(cascade_path)
    
    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(30, 30)
    )
    
    results = []
    for (x, y, w, h) in faces:
        results.append({
            "x": int(x),
            "y": int(y),
            "width": int(w),
            "height": int(h)
        })
    
    return results

# Cache transforms
_transforms_cache = {}

def get_transforms_cached(image_size, mean, std):
    """Get transforms with caching"""
    key = (image_size, mean, std)
    if key not in _transforms_cache:
        _transforms_cache[key] = transforms.Compose([
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=mean, std=std)
        ])
    return _transforms_cache[key]

def classify_image(model, image_path, device, face_box=None):
    """Classify image with optimization"""
    # Load image
    image = Image.open(image_path).convert("RGB")
    
    # Crop to face if bounding box provided
    if face_box:
        x, y, w, h = face_box["x"], face_box["y"], face_box["width"], face_box["height"]
        padding = int(0.2 * min(w, h))
        x = max(0, x - padding)
        y = max(0, y - padding)
        w = w + 2 * padding
        h = h + 2 * padding
        image = image.crop((x, y, x + w, y + h))
    
    # Get model data config (cached)
    probe = timm.create_model("vit_large_patch16_dinov3", pretrained=False, num_classes=0, global_pool="", img_size=IMAGE_SIZE)
    data_cfg = resolve_model_data_config(probe)
    mean = tuple(data_cfg["mean"])
    std = tuple(data_cfg["std"])
    del probe
    
    transform = get_transforms_cached(IMAGE_SIZE, mean, std)
    
    # Apply transform
    tensor = transform(image).unsqueeze(0).to(device)
    
    # Use half precision for GPU
    if device.type == 'cuda':
        tensor = tensor.half()
    
    # Inference with torch.no_grad for speed
    with torch.no_grad():
        logits = model(tensor)
        probabilities = F.softmax(logits, dim=1)
    
    probs = probabilities.squeeze().cpu().float().numpy()
    predicted_idx = int(np.argmax(probs))
    predicted_class = CLASS_NAMES[predicted_idx]
    confidence = float(probs[predicted_idx])
    
    all_probs = {CLASS_NAMES[i]: float(probs[i]) for i in range(len(CLASS_NAMES))}
    
    return {
        "className": predicted_class,
        "label": LABEL_MAP[predicted_class],
        "confidence": confidence,
        "color": CLASS_COLORS[predicted_class],
        "allProbabilities": all_probs
    }

def main():
    parser = argparse.ArgumentParser(description="Face Spoofing Detection")
    parser.add_argument("--image", required=True, help="Path to input image")
    parser.add_argument("--model", required=True, help="Path to model checkpoint")
    parser.add_argument("--output", required=True, help="Path to output JSON")
    parser.add_argument("--warmup", action="store_true", help="Warmup model (keep loaded)")
    args = parser.parse_args()
    
    # Security: Validate paths
    image_path = Path(args.image).resolve()
    model_path = Path(args.model).resolve()
    output_path = Path(args.output).resolve()
    
    if not image_path.exists():
        print(json.dumps({"error": f"Image not found: {image_path}"}))
        sys.exit(1)
    
    if not model_path.exists():
        print(json.dumps({"error": f"Model not found: {model_path}"}))
        sys.exit(1)
    
    # Device setup
    device = get_device()
    
    # Load model
    try:
        start_time = time.time()
        model = load_model(model_path, device)
        load_time = time.time() - start_time
    except Exception as e:
        print(json.dumps({"error": f"Failed to load model: {str(e)}"}))
        sys.exit(1)
    
    # Detect faces
    faces = detect_faces(str(image_path))
    
    # Get original image dimensions
    with Image.open(image_path) as img:
        img_width, img_height = img.size
    
    results = []
    
    if not faces:
        # If no face detected, classify whole image
        classification = classify_image(model, str(image_path), device)
        results.append({
            "boundingBox": {
                "x": 0,
                "y": 0,
                "width": img_width,
                "height": img_height
            },
            "classification": classification
        })
    else:
        for face in faces:
            classification = classify_image(model, str(image_path), device, face)
            results.append({
                "boundingBox": face,
                "classification": classification
            })
    
    output = {
        "imageWidth": img_width,
        "imageHeight": img_height,
        "detections": results,
        "modelUsed": "DINOv3 ViT-Large",
        "device": str(device),
        "loadTime": f"{load_time:.2f}s"
    }
    
    with open(output_path, 'w') as f:
        json.dump(output, f, indent=2)
    
    print(json.dumps(output))

if __name__ == "__main__":
    main()
