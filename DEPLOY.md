# 🚀 Deployment Guide

## Pilihan Deployment

### ⚠️ Peringatan Penting
Model **DINOv3 ViT-Large** sangat besar (1.9GB ONNX, ~2GB RAM). **Vercel/Netlify serverless TIDAK bisa** menjalankan model ini karena:
- Limit function size: 50MB
- Limit memory: 1024MB
- Timeout: 10-30 detik
- Tidak ada dukungan Python native

## Opsi 1: Vercel (Frontend) + Hugging Face (Model) ⭐ Recommended
**Cocok untuk:** Production, scalability, gratis
**Biaya:** Vercel (gratis) + Hugging Face (gratis untuk public)

### 1. Upload Model ke Hugging Face
```bash
# Install huggingface-cli
pip install huggingface_hub

# Login
huggingface-cli login

# Buat repo baru di Hugging Face (via website)
# Lalu upload model:
huggingface-cli upload your-username/spoofing-detection model/model.onnx --repo-type model

# Atau upload via git
# Clone repo yang dibuat di HF, copy model.onnx, push
```

### 2. Buat Hugging Face Inference API
```python
# app.py untuk Hugging Face Space
import gradio as gr
import numpy as np
from PIL import Image
import onnxruntime as ort

# Load model
session = ort.InferenceSession("model.onnx", providers=['CPUExecutionProvider'])

CLASS_NAMES = ["fake_mannequin", "fake_mask", "fake_printed", "fake_screen", "fake_unknown", "realperson"]
LABEL_MAP = {
    "fake_mannequin": "Fake Mannequin",
    "fake_mask": "Fake Mask",
    "fake_printed": "Fake Printed",
    "fake_screen": "Fake Screen",
    "fake_unknown": "Fake Unknown",
    "realperson": "Real Person"
}

def predict(image):
    # Preprocess
    image = image.resize((224, 224))
    img_array = np.array(image, dtype=np.float32) / 255.0
    img_array = (img_array - np.array([0.485, 0.456, 0.406], dtype=np.float32)) / np.array([0.229, 0.224, 0.225], dtype=np.float32)
    img_array = np.transpose(img_array, (2, 0, 1))
    img_array = np.expand_dims(img_array, axis=0)
    
    # Inference
    outputs = session.run(None, {session.get_inputs()[0].name: img_array})
    logits = outputs[0]
    exp_logits = np.exp(logits - np.max(logits))
    probs = exp_logits / np.sum(exp_logits)
    
    predicted_idx = int(np.argmax(probs))
    predicted_class = CLASS_NAMES[predicted_idx]
    
    return {
        "class": predicted_class,
        "label": LABEL_MAP[predicted_class],
        "confidence": float(probs[predicted_idx])
    }

# Gradio app
demo = gr.Interface(
    fn=predict,
    inputs=gr.Image(),
    outputs=gr.JSON(),
    title="Face Spoofing Detection"
)

demo.launch()
```

### 3. Requirements untuk HF Space
```
# requirements.txt
onnxruntime
gradio
Pillow
numpy
```

### 4. Deploy Frontend ke Vercel
```bash
# Build Next.js
npm run build

# Deploy ke Vercel
vercel --prod
```

### 5. Update API URL Frontend
```typescript
// lib/services/SpoofingDetectionService.ts
const HF_API_URL = "https://your-username-spoofing-detection.hf.space/api/predict";

export class SpoofingDetectionService {
  async detect(file: File) {
    const formData = new FormData();
    formData.append('image', file);
    
    const response = await fetch(HF_API_URL, {
      method: 'POST',
      body: formData,
    });
    
    return response.json();
  }
}
```

---

## Opsi 2: Railway (Fullstack) 🚂
**Cocok untuk:** Fullstack deployment, tidak mau pisah frontend-backend
**Biaya:** $5-10/bulan (dapat $5 gratis untuk starter)

### 1. Setup Railway
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Init project
railway init
```

### 2. Create railway.json
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm start",
    "healthcheckPath": "/api/health",
    "healthcheckTimeout": 100,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### 3. Update package.json scripts
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "postinstall": "pip install torch torchvision timm opencv-python Pillow numpy onnxruntime"
  }
}
```

### 4. Add nixpacks.toml
```toml
# nixpacks.toml
providers = ["node", "python"]

[phases.build]
cmds = [
    "npm install",
    "pip install -r requirements.txt"
]

[phases.setup]
nixPkgs = ["nodejs", "python3", "pip"]
```

### 5. Deploy
```bash
railway up
```

---

## Opsi 3: Render (Fullstack) 🎨
**Cocok untuk:** Gratis tier, fullstack
**Biaya:** Gratis (sleep after 15 min inactivity)

### 1. Create render.yaml
```yaml
services:
  - type: web
    name: spoofing-detection
    env: node
    buildCommand: npm install && pip install -r requirements.txt
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: PYTHON_VERSION
        value: 3.9
    plan: standard
    healthCheckPath: /api/health
```

### 2. Deploy via GitHub
- Push ke GitHub
- Connect ke Render
- Auto deploy

---

## Opsi 4: Self-Hosted (VPS/Cloud) 🖥️
**Cocok untuk:** Full control, on-premise
**Biaya:** $5-20/bulan (DigitalOcean, Linode, AWS EC2)

### 1. Setup VPS (Ubuntu)
```bash
# SSH ke VPS
ssh root@your-vps-ip

# Install Node.js
apt update
apt install -y nodejs npm

# Install Python
apt install -y python3-pip

# Install dependencies
pip install torch torchvision timm opencv-python Pillow numpy onnxruntime

# Clone repo
git clone https://github.com/your-username/your-repo.git
cd your-repo

# Install npm deps
npm install

# Build
npm run build

# Start with PM2
npm install -g pm2
pm2 start npm --name "spoofing-app" -- start
pm2 save
pm2 startup
```

### 2. Setup Nginx (Reverse Proxy)
```nginx
# /etc/nginx/sites-available/spoofing
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 3. SSL dengan Certbot
```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d your-domain.com
```

---

## 📊 Perbandingan

| Opsi | Biaya | Setup | Kecepatan | Skalabilitas |
|------|-------|-------|-----------|--------------|
| **Vercel + HF** | Gratis | Mudah | Tergantung HF | Tinggi |
| **Railway** | $5-10/bln | Mudah | Cepat | Sedang |
| **Render** | Gratis | Mudah | Lambat (sleep) | Rendah |
| **VPS** | $5-20/bln | Sulit | Cepat | Manual |

---

## 🎯 Rekomendasi Saya

**Untuk demo/presentation:**
→ **Vercel + Hugging Face** (gratis, gampang)

**Untuk production sungguhan:**
→ **Railway** atau **VPS** (lebih reliable, tidak depend ke HF)

**Untuk development:**
→ **Render** (gratis, tapi lambat)

---

## ⚡ Quick Deploy

### Vercel + HF (Paling Cepat Setup)
```bash
# 1. Upload model ke Hugging Face
# 2. Buat HF Space dengan Gradio
# 3. Deploy frontend ke Vercel
vercel --prod
# 4. Update API URL di frontend
```

### Railway (Paling Simple)
```bash
# 1. Install Railway CLI
npm install -g @railway/cli

# 2. Login
railway login

# 3. Deploy
railway up

# Selesai!
```

---

## 📝 Notes

- **Model size**: 1.9GB (ONNX) → pastikan platform support
- **RAM**: Butuh ~2GB RAM untuk inference
- **GPU**: Kalau ada GPU, inference jauh lebih cepat (2-5 detik)
- **Cold start**: Platform serverless akan lambat saat pertama kali (model loading)

## 🔗 Links

- [Vercel](https://vercel.com)
- [Hugging Face Spaces](https://huggingface.co/spaces)
- [Railway](https://railway.app)
- [Render](https://render.com)
- [DigitalOcean](https://www.digitalocean.com)
