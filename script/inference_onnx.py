import sys
import os
import json
import argparse
import time
from pathlib import Path
from PIL import Image
import numpy as np

# Try to import ONNX Runtime
try:
    import onnxruntime as ort
    ONNX_AVAILABLE = True
except ImportError:
    ONNX_AVAILABLE = False

# Face detection - using OpenCV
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

IMAGE_SIZE = 224  # Reduced size for faster inference

# Normalization constants for ImageNet (float32)
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

# Model cache
_session_cache = {}

def get_session(onnx_path):
    """Get or create ONNX Runtime session"""
    if onnx_path not in _session_cache:
        # Use all available providers (CPU, CUDA, etc.)
        providers = ort.get_available_providers()
        sess_options = ort.SessionOptions()
        sess_options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        sess_options.intra_op_num_threads = 4  # Use 4 threads for CPU
        
        _session_cache[onnx_path] = ort.InferenceSession(
            onnx_path, 
            sess_options,
            providers=providers
        )
    return _session_cache[onnx_path]

def preprocess_image(image):
    """Preprocess image for ONNX inference"""
    # Resize
    image = image.resize((IMAGE_SIZE, IMAGE_SIZE))
    
    # Convert to numpy (float32!)
    img_array = np.array(image, dtype=np.float32) / 255.0
    
    # Normalize
    img_array = (img_array - MEAN) / STD
    
    # HWC to CHW
    img_array = np.transpose(img_array, (2, 0, 1))
    
    # Add batch dimension
    img_array = np.expand_dims(img_array, axis=0)
    
    return img_array

def detect_faces(image_path):
    """Detect faces using OpenCV Haar Cascade"""
    image = cv2.imread(image_path)
    if image is None:
        return []
    
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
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

def classify_image(session, image_path, face_box=None):
    """Classify image using ONNX"""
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
    
    # Preprocess
    input_data = preprocess_image(image)
    
    # Run inference
    input_name = session.get_inputs()[0].name
    outputs = session.run(None, {input_name: input_data})
    
    # Get probabilities
    logits = outputs[0]
    exp_logits = np.exp(logits - np.max(logits))
    probs = exp_logits / np.sum(exp_logits)
    
    probs = probs.squeeze()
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
    parser = argparse.ArgumentParser(description="Face Spoofing Detection (ONNX)")
    parser.add_argument("--image", required=True, help="Path to input image")
    parser.add_argument("--model", required=True, help="Path to ONNX model")
    parser.add_argument("--output", required=True, help="Path to output JSON")
    args = parser.parse_args()
    
    if not ONNX_AVAILABLE:
        print(json.dumps({"error": "ONNX Runtime not installed. Run: pip install onnxruntime"}))
        sys.exit(1)
    
    image_path = Path(args.image).resolve()
    model_path = Path(args.model).resolve()
    output_path = Path(args.output).resolve()
    
    if not image_path.exists():
        print(json.dumps({"error": f"Image not found: {image_path}"}))
        sys.exit(1)
    
    if not model_path.exists():
        print(json.dumps({"error": f"ONNX model not found: {model_path}"}))
        sys.exit(1)
    
    # Load ONNX model
    start_time = time.time()
    session = get_session(str(model_path))
    load_time = time.time() - start_time
    
    # Detect faces
    faces = detect_faces(str(image_path))
    
    with Image.open(image_path) as img:
        img_width, img_height = img.size
    
    results = []
    
    if not faces:
        classification = classify_image(session, str(image_path))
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
            classification = classify_image(session, str(image_path), face)
            results.append({
                "boundingBox": face,
                "classification": classification
            })
    
    output = {
        "imageWidth": img_width,
        "imageHeight": img_height,
        "detections": results,
        "modelUsed": "DINOv3 ViT-Large (ONNX)",
        "device": "CPU (ONNX Runtime)",
        "loadTime": f"{load_time:.2f}s"
    }
    
    with open(output_path, 'w') as f:
        json.dump(output, f, indent=2)
    
    print(json.dumps(output))

if __name__ == "__main__":
    main()
