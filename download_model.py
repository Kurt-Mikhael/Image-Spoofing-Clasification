# Railway deployment script
# This script downloads the model from Hugging Face Hub during deployment

import os
import sys

# Skip if model already exists
if os.path.exists("model.onnx"):
    print("Model already exists, skipping download...")
    sys.exit(0)

try:
    from huggingface_hub import hf_hub_download
    
    print("Downloading model from Hugging Face Hub...")
    model_path = hf_hub_download(
        repo_id="MikeyWeilds/spoofing",
        filename="model.onnx",
        repo_type="model",
        cache_dir="./model_cache"
    )
    print(f"Model downloaded to: {model_path}")
    
    # Copy to expected location
    import shutil
    if model_path != "model.onnx":
        shutil.copy(model_path, "model.onnx")
        print("Model copied to current directory")
    
    print("Done!")
    
except Exception as e:
    print(f"Warning: Could not download model: {e}")
    print("Please ensure model.onnx is available in the working directory")
    sys.exit(0)  # Don't fail build, just warn
