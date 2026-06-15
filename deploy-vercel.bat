# Simple Vercel deployment script
# Just deploy the frontend to Vercel

# 1. Install Vercel CLI
npm install -g vercel

# 2. Login (if not already)
vercel login

# 3. Deploy
vercel --prod

# Note: Backend will be configured separately
# Backend URL should be set in environment variables
