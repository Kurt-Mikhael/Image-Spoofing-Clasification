# Railway deployment with model download
# This script runs during build to download the model

import os
import sys
from huggingface_hub import hf_hub_download

print("Downloading model from Hugging Face Hub...")

try:
    model_path = hf_hub_download(
        repo_id="MikeyWeilds/spoofing",
        filename="model.onnx",
        repo_type="model",
        cache_dir="./model_cache"
    )
    print(f"Model downloaded to: {model_path}")
    
    # Create symlink or copy to expected location
    if os.path.exists("model.onnx"):
        os.remove("model.onnx")
    
    # Copy to current directory
    import shutil
    shutil.copy(model_path, "model.onnx")
    print("Model copied to current directory")
    
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)

print("Done!")
