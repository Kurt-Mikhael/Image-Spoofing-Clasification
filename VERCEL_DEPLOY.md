# 🚀 Deploy ke Vercel (Frontend)

## 📋 Langkah Deploy

### 1. Install Vercel CLI
```bash
npm install -g vercel
```

### 2. Login ke Vercel
```bash
vercel login
```

### 3. Deploy Frontend
```bash
# Deploy ke Vercel (production)
vercel --prod
```

### 4. Set Environment Variables
Setelah deploy, buka Vercel Dashboard:
1. Pilih project
2. Settings → Environment Variables
3. Tambahkan:
   ```
   NEXT_PUBLIC_HF_API_URL=https://your-hf-space-url.hf.space/api/predict
   ```

### 5. Re-deploy (untuk apply env vars)
```bash
vercel --prod
```

---

## 🎯 Backend Options

### Option A: Hugging Face Space (Recommended)
1. Buat Space di https://huggingface.co/spaces
2. Upload `app.py` dan `requirements.txt` (tanpa model file)
3. Model akan di-download otomatis dari HF Hub

### Option B: Railway (Fullstack)
```bash
# Deploy ke Railway
railway login
railway up
```

### Option C: Local Development
```bash
# Run locally
npm run dev
```

---

## 📁 Files untuk Deploy

```
├── app/                    ← Next.js frontend
│   ├── api/               ← API routes (opsional)
│   ├── components/        ← React components
│   ├── page.tsx           ← Main page
│   └── layout.tsx         ← Layout
├── lib/                    ← Services
├── public/                 ← Static assets
├── package.json           ← Dependencies
├── vercel.json           ← Vercel config
└── .env.local            ← Environment variables (untuk lokal)
```

---

## 🎨 Environment Variables

### `.env.local` (Development)
```
NEXT_PUBLIC_HF_API_URL=https://your-hf-space-url.hf.space/api/predict
```

### Vercel Dashboard (Production)
```
NEXT_PUBLIC_HF_API_URL=https://your-hf-space-url.hf.space/api/predict
```

---

## 🚀 Quick Commands

```bash
# Install dependencies
npm install

# Run locally
npm run dev

# Deploy to Vercel
vercel --prod
```

---

## ✅ Checklist

- [ ] Vercel CLI installed
- [ ] Vercel login successful
- [ ] Environment variables set
- [ ] Deploy successful
- [ ] Backend API accessible
- [ ] Frontend can call backend

---

## 📝 Notes

- **Frontend**: Next.js app di Vercel
- **Backend**: Hugging Face Space (Gradio)
- **Model**: Downloaded dari HF Hub saat runtime
- **Gratis**: Vercel (gratis) + HF (gratis)

---

## 🆘 Troubleshooting

### CORS Error
```
# Pastikan backend HF mengizinkan CORS
# Gradio sudah handle CORS otomatis
```

### Model Not Found
```
# Pastikan HF Space sudah berjalan
# Check HF Space logs
```

### Build Error
```
# Pastikan package.json lengkap
# Hapus node_modules dan lock file
npm install
```

---

## 🎉 Done!

URL akan tampil setelah deploy:
```
https://your-project.vercel.app
```

Selamat deploy! 🚀
