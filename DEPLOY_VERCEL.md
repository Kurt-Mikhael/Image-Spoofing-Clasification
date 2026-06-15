# 🚀 Deploy ke Vercel (Frontend) + Hugging Face (Backend)

## ✅ Status Saat Ini
- ✅ Model ONNX sudah di-export (1.9 MB)
- ✅ Model sudah di-upload ke Hugging Face: https://huggingface.co/MikeyWeilds/spoofing
- ✅ Frontend Next.js siap deploy

---

## 🎯 Langkah Deploy

### 1. Buat Hugging Face Space (Backend API)

**Sudah ada model repo, sekarang buat Space untuk API:**

1. Buka: https://huggingface.co/spaces
2. Click **"Create new Space"**
3. Pilih:
   - **Space name:** `spoofing-api` (atau nama lain)
   - **SDK:** `Gradio`
   - **Visibility:** `Public`
   - **License:** `mit`
4. Click **Create Space**

### 2. Upload File ke Space

**File yang diperlukan dari folder `hf-backend/`:**
```
app.py              ← WAJIB
requirements.txt    ← WAJIB
model.onnx         ← WAJIB (copy dari folder model/)
model.onnx.data    ← WAJIB (copy dari folder model/)
```

**Cara upload:**
1. Buka Space yang baru dibuat
2. Tab **"Files"** → **"Upload files"**
3. Upload ke-4 file di atas
4. Wait for build (5-10 menit)

### 3. Dapatkan API URL

**URL akan jadi:**
```
https://mikeyweilds-spoofing-api.hf.space/api/predict
```

### 4. Update Environment Variable

**Buat file `.env.local`:**
```bash
# Ganti dengan URL Space kamu
NEXT_PUBLIC_HF_API_URL=https://mikeyweilds-spoofing-api.hf.space/api/predict
```

### 5. Deploy ke Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

**Atau via GitHub:**
1. Push repo ke GitHub
2. Connect ke https://vercel.com
3. Import project
4. Set environment variable
5. Deploy

---

## 📁 Struktur File untuk Deploy

```
📁 Root Project (untuk Vercel)
├── app/                 ← Next.js frontend
│   ├── api/            ← API routes
│   ├── components/     ← React components
│   └── page.tsx        ← Main page
├── lib/                 ← Services & interfaces
├── public/              ← Static assets
├── .env.local           ← Environment variables
├── vercel.json         ← Vercel config
├── package.json        ← Dependencies
└── tsconfig.json       ← TypeScript config

📁 hf-backend/ (untuk Hugging Face Space)
├── app.py              ← HF API
├── requirements.txt    ← Python deps
├── model.onnx         ← Model (copy dari model/)
└── model.onnx.data    ← Model data (copy dari model/)
```

---

## 🔧 Troubleshooting

### HF Space Build Error
```
# Jika error "model.onnx not found"
# Pastikan model.onnx.data juga di-upload!

# File model.onnx.data (1.2 GB) juga WAJIB ada!
```

### Vercel Environment Variable
```
# Pastikan variable name EXACT:
NEXT_PUBLIC_HF_API_URL

# Bukan:
HF_API_URL atau NEXT_PUBLIC_HF_URL
```

### CORS Error
```
# Kalau ada error CORS dari HF
# HF Gradio sudah handle CORS, tapi kalau masih error:
# 1. Cek HF Space sudah "Running" (bukan "Building")
# 2. Pastikan URL benar
```

---

## 📊 API Response Format

**Contoh response dari HF API:**
```json
{
  "imageWidth": 640,
  "imageHeight": 480,
  "detections": [{
    "boundingBox": {
      "x": 0,
      "y": 0,
      "width": 640,
      "height": 480
    },
    "classification": {
      "className": "realperson",
      "label": "Real Person",
      "confidence": 0.95,
      "color": "#6C5CE7",
      "allProbabilities": {
        "realperson": 0.95,
        "fake_screen": 0.02,
        ...
      }
    }
  }]
}
```

---

## 🎨 Contoh .env.local

```
# ==========================================
# Vercel + Hugging Face Production
# ==========================================
NEXT_PUBLIC_HF_API_URL=https://mikeyweilds-spoofing-api.hf.space/api/predict

# ==========================================
# (Optional) Development (lokal)
# ==========================================
# NODE_ENV=development
# NEXT_TELEMETRY_DISABLED=1
```

---

## 🚀 Quick Commands

```bash
# 1. Export model ONNX
python script/export_onnx.py --model model/ver34_clean_package_best.pt

# 2. Copy model ke hf-backend/
cp model/model.onnx hf-backend/
cp model/model.onnx.data hf-backend/

# 3. Upload ke HF Space (manual via website)

# 4. Set environment variable
set NEXT_PUBLIC_HF_API_URL=https://mikeyweilds-spoofing-api.hf.space/api/predict

# 5. Deploy ke Vercel
vercel --prod
```

---

## ✅ Checklist

- [ ] Buat HF Space (bukan model repo)
- [ ] Upload `app.py`, `requirements.txt`, `model.onnx`, `model.onnx.data`
- [ ] Tunggu build status: "Running"
- [ ] Copy API URL ke `.env.local`
- [ ] Deploy frontend ke Vercel
- [ ] Test upload image dari website
- [ ] Hasil prediksi muncul

---

**Selamat deploy!** 🎉
