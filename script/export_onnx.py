import sys
import os
import io

# Fix encoding issues on Windows - MUST be first
os.environ['PYTHONIOENCODING'] = 'utf-8'
os.environ['WANDB_MODE'] = 'disabled'
os.environ['WANDB_SILENT'] = 'true'
os.environ['WANDB_CONSOLE'] = 'off'
os.environ['TORCH_ONNX_ENABLE_LEGACY_EXPORT'] = '1'

# Force UTF-8 encoding for stdout/stderr
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

import argparse
import time
from pathlib import Path
import warnings
warnings.filterwarnings('ignore')

# PyTorch imports
import torch
from torch import nn
import timm

# Constants
CLASS_NAMES = [
    "fake_mannequin",
    "fake_mask", 
    "fake_printed",
    "fake_screen",
    "fake_unknown",
    "realperson"
]

IMAGE_SIZE = 224

# Model architecture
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
    def __init__(self, backbone_name, num_classes, image_size=224, feature_dropout_p=0.1, 
                 head_name="msd_linear", hidden_dim=1024, head_dropout_p=0.25, 
                 msd_samples=5, use_grad_checkpointing=False):
        super().__init__()
        self.backbone = timm.create_model(
            backbone_name, pretrained=False, num_classes=0, global_pool="", img_size=image_size
        )
        for module in self.backbone.modules():
            if hasattr(module, "fused_attn"):
                module.fused_attn = False
        self.feature_dropout = nn.Dropout(feature_dropout_p)
        feature_dim = self.backbone.num_features * 2
        if head_name == "msd_linear":
            self.head = MultiSampleDropoutLinearHead(feature_dim, num_classes, head_dropout_p, msd_samples)
        else:
            raise ValueError(f"Unsupported head_name: {head_name}")

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        feats = self.backbone(x)
        cls_token = feats[:, 0, :]
        patch_mean = feats[:, 1:, :].mean(dim=1)
        features = self.feature_dropout(torch.cat([cls_token, patch_mean], dim=1))
        return self.head(features)

def load_pytorch_model(checkpoint_path, device):
    """Load PyTorch model"""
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
    model.to(device)
    return model

def export_to_onnx(model, device, output_path):
    """Export model to ONNX format"""
    print("Exporting model to ONNX...")
    print("This may take 2-5 minutes...")
    
    dummy_input = torch.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE).to(device)
    
    # Use torch.jit.trace for ScriptModule compatibility
    try:
        print("Tracing model...")
        with torch.no_grad():
            traced_model = torch.jit.trace(model, dummy_input)
        
        print("Exporting to ONNX...")
        # Suppress PyTorch ONNX verbose output
        import logging
        logging.getLogger('torch.onnx').setLevel(logging.ERROR)
        
        # Try legacy export with traced model
        torch.onnx.export(
            traced_model,
            dummy_input,
            output_path,
            export_params=True,
            opset_version=18,  # Use opset 18 for compatibility
            do_constant_folding=True,
            input_names=['input'],
            output_names=['output'],
        )
        
        print(f"ONNX model exported to: {output_path}")
        print(f"Model size: {os.path.getsize(output_path) / 1024 / 1024:.1f} MB")
        
    except Exception as e:
        print(f"Trace export failed: {e}")
        print("\nTrying direct export...")
        
        try:
            with torch.no_grad():
                torch.onnx.export(
                    model,
                    dummy_input,
                    output_path,
                    export_params=True,
                    opset_version=18,
                    do_constant_folding=True,
                    input_names=['input'],
                    output_names=['output'],
                )
            print(f"ONNX model exported to: {output_path}")
            print(f"Model size: {os.path.getsize(output_path) / 1024 / 1024:.1f} MB")
        except Exception as e2:
            print(f"Direct export also failed: {e2}")
            print("\nTROUBLESHOOTING:")
            print("1. PyTorch 2.12+ has a new ONNX exporter that may have issues")
            print("2. Try: pip install 'torch==2.1.0' 'torchvision==0.16.0'")
            print("3. Or use PyTorch CPU inference without ONNX")
            raise

def main():
    parser = argparse.ArgumentParser(description="Export model to ONNX")
    parser.add_argument("--model", required=True, help="Path to model checkpoint")
    parser.add_argument("--output", default="model/model.onnx", help="Output ONNX path")
    args = parser.parse_args()
    
    model_path = Path(args.model).resolve()
    output_path = Path(args.output).resolve()
    
    if not model_path.exists():
        print(f"Model not found: {model_path}")
        sys.exit(1)
    
    device = torch.device("cpu")
    print(f"Using device: {device}")
    
    # Load model
    print("Loading PyTorch model...")
    start = time.time()
    model = load_pytorch_model(model_path, device)
    print(f"Model loaded in {time.time() - start:.1f}s")
    
    # Export
    export_to_onnx(model, device, output_path)
    
    print("Done!")
    print("You can now use the ONNX model for faster inference.")

if __name__ == "__main__":
    main()
