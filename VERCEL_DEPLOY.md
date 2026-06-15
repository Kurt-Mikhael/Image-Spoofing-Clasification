# 🚀 Deploy ke Vercel (Frontend) + Hugging Face (Backend)

## ⚠️ Perhatian
Vercel serverless **TIDAK BISA** menjalankan model ONNX 1.9GB karena:
- Function size limit: 50MB
- Memory limit: 1024MB
- Timeout: 10-60 detik

**Solusi:** Deploy frontend (Next.js) ke Vercel + backend (model ONNX) ke Hugging Face Spaces

---

## 🎯 Langkah 1: Deploy Backend ke Hugging Face

### 1. Buat Hugging Face Account
- Buka: https://huggingface.co/join
- Buat akun gratis

### 2. Buat New Space
- Buka: https://huggingface.co/new-space
- Pilih **Gradio SDK**
- Nama: `face-spoofing-detection` (atau nama lain)
- Visibility: **Public** (gratis)

### 3. Upload File ke Space
```bash
# Install huggingface-cli
pip install huggingface_hub

# Login
huggingface-cli login

# Clone repo Space yang baru dibuat
git clone https://huggingface.co/spaces/YOUR_USERNAME/face-spoofing-detection
cd face-spoofing-detection

# Copy files dari project kita
copy ..\hf-backend\app.py .
copy ..\hf-backend\requirements.txt .
copy ..\model\model.onnx .

# Push ke Hugging Face
git add .
git commit -m "Initial deployment"
git push
```

**Atau via website:**
1. Buka Space di HF
2. Tab **Files** → **Upload files**
3. Upload: `app.py`, `requirements.txt`, `model.onnx`

### 4. Tunggu Build
- HF akan otomatis build dan deploy
- Status: **Building** → **Running**
- Biasanya 5-10 menit pertama kali

### 5. Test API
```bash
# URL Space akan jadi:
# https://your-username-face-spoofing-detection.hf.space

# Test dengan curl:
curl -X POST https://your-username-face-spoofing-detection.hf.space/run/predict \
  -F "image=@test.jpg"
```

---

## 🎯 Langkah 2: Deploy Frontend ke Vercel

### 1. Install Vercel CLI
```bash
npm install -g vercel
```

### 2. Setup Environment Variable
```bash
# Buat file .env.local
echo NEXT_PUBLIC_HF_API_URL=https://your-username-face-spoofing-detection.hf.space/run/predict > .env.local
```

**Atau lewat Vercel Dashboard:**
1. Buka project di Vercel
2. Settings → Environment Variables
3. Add: `NEXT_PUBLIC_HF_API_URL`

### 3. Build & Deploy
```bash
# Build project
npm run build

# Deploy ke Vercel
vercel

# Atau deploy production
vercel --prod
```

**Atau via GitHub:**
1. Push repo ke GitHub
2. Connect ke Vercel (vercel.com)
3. Import project
4. Set environment variable
5. Deploy

### 4. Hasil
- **Frontend URL:** `https://your-project.vercel.app`
- **Backend URL:** `https://your-username-face-spoofing-detection.hf.space`

---

## 🎯 Langkah 3: Update API URL (Kalau pakai GitHub)

Kalau deploy via GitHub + Vercel Dashboard:

1. Buka project di Vercel Dashboard
2. Settings → Environment Variables
3. Tambahkan:
   ```
   Key: NEXT_PUBLIC_HF_API_URL
   Value: https://your-username-face-spoofing-detection.hf.space/run/predict
   ```
4. Re-deploy

---

## 📁 Struktur File untuk Deploy

```
hf-backend/          → Upload ke Hugging Face
├── app.py
├── requirements.txt
└── README.md

/ (root)
├── .env.local        → NEXT_PUBLIC_HF_API_URL=xxx
├── vercel.json       → Vercel config
├── package.json
└── ...
```

---

## 🔧 Troubleshooting

### HF Space Build Error
```
# Jika model.onnx terlalu besar (1.9GB)
# Hugging Face gratis limit: 10GB per repo

# Solusi:
# 1. Gunakan Git LFS untuk file besar
git lfs track "*.onnx"
git add .gitattributes
git add model.onnx
git commit -m "Add model via LFS"
git push

# 2. Atau upload via website (upload file langsung)
```

### Vercel Build Error
```
# Jika error "Module not found"
# Pastikan semua dependencies di package.json

npm install
npm run build

# Kalau masih error, cek vercel.json:
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next"
}
```

### CORS Error
```
# Kalau frontend tidak bisa akses HF API
# CORS biasanya sudah di-handle HF, tapi kalau tidak:

# Di app.py HF, tambahkan:
# (Sudah di-handle oleh Gradio otomatis)
```

---

## 🎨 Custom Domain (Opsional)

### Vercel Custom Domain
1. Buka Vercel Dashboard
2. Project → Settings → Domains
3. Add Domain: `your-domain.com`
4. Follow DNS setup

### Hugging Face Custom Domain
- HF gratis tidak support custom domain
- Pakai URL HF default

---

## 💰 Biaya

| Platform | Biaya | Limit |
|----------|-------|-------|
| **Vercel** | Gratis | 100GB bandwidth, 10s function timeout |
| **Hugging Face** | Gratis | 10GB storage, 2GB RAM, CPU only |

**Kalau butuh lebih:**
- Vercel Pro: $20/bulan
- Hugging Face Pro: $9/bulan

---

## ✅ Checklist Deploy

- [ ] Model ONNX sudah di-export (`model/model.onnx`)
- [ ] Hugging Face Space berjalan tanpa error
- [ ] API URL HF sudah benar
- [ ] Environment variable `NEXT_PUBLIC_HF_API_URL` sudah di-set
- [ ] Frontend berhasil deploy ke Vercel
- [ ] Test upload image dari Vercel → hasil muncul

---

## 🚀 Quick Deploy (5 Menit)

```bash
# 1. Export model
python script/export_onnx.py --model model/ver34_clean_package_best.pt

# 2. Push ke HF Space (manual upload via website)

# 3. Set env var
set NEXT_PUBLIC_HF_API_URL=https://your-username-face-spoofing-detection.hf.space/run/predict

# 4. Deploy ke Vercel
vercel --prod

# Done!
```

---

## 📞 Support

- **Hugging Face:** https://huggingface.co/docs
- **Vercel:** https://vercel.com/docs
- **Gradio:** https://gradio.app/docs

Selamat deploy! 🎉
