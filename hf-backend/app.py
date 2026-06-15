import gradio as gr
import numpy as np
from PIL import Image
import onnxruntime as ort
import json

# Load ONNX model
session = ort.InferenceSession("model.onnx", providers=['CPUExecutionProvider'])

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

IMAGE_SIZE = 224
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

def predict(image):
    """Predict spoofing class from image"""
    if image is None:
        return json.dumps({"error": "No image provided"})
    
    # Preprocess
    image = image.resize((IMAGE_SIZE, IMAGE_SIZE))
    img_array = np.array(image, dtype=np.float32) / 255.0
    img_array = (img_array - MEAN) / STD
    img_array = np.transpose(img_array, (2, 0, 1))
    img_array = np.expand_dims(img_array, axis=0)
    
    # Inference
    input_name = session.get_inputs()[0].name
    outputs = session.run(None, {input_name: img_array})
    
    logits = outputs[0]
    exp_logits = np.exp(logits - np.max(logits))
    probs = exp_logits / np.sum(exp_logits)
    probs = probs.squeeze()
    
    predicted_idx = int(np.argmax(probs))
    predicted_class = CLASS_NAMES[predicted_idx]
    confidence = float(probs[predicted_idx])
    
    all_probs = {CLASS_NAMES[i]: float(probs[i]) for i in range(len(CLASS_NAMES))}
    
    result = {
        "imageWidth": image.width,
        "imageHeight": image.height,
        "detections": [{
            "boundingBox": {
                "x": 0,
                "y": 0,
                "width": image.width,
                "height": image.height
            },
            "classification": {
                "className": predicted_class,
                "label": LABEL_MAP[predicted_class],
                "confidence": confidence,
                "color": CLASS_COLORS[predicted_class],
                "allProbabilities": all_probs
            }
        }],
        "modelUsed": "DINOv3 ViT-Large (ONNX)",
        "device": "CPU (ONNX Runtime)"
    }
    
    return json.dumps(result, indent=2)

# Gradio interface
demo = gr.Interface(
    fn=predict,
    inputs=gr.Image(type="pil"),
    outputs=gr.Textbox(label="Result"),
    title="Face Spoofing Detection",
    description="Upload an image to detect face spoofing attacks",
    examples=[],
    allow_flagging="never"
)

# Launch
if __name__ == "__main__":
    demo.launch()
