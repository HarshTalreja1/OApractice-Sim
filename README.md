# Placement OA Simulator (Spring Boot + React + Gemini)

## Run
1. Get a free key: https://aistudio.google.com/apikey
2. Backend (Java 17+):
   cd backend
   export GEMINI_API_KEY=your_key        # Windows PowerShell: $env:GEMINI_API_KEY="your_key"
   mvn spring-boot:run                   # http://localhost:8080
3. Frontend (Node 18+):
   cd frontend && npm install && npm run dev   # http://localhost:5173

Optional: export GEMINI_MODEL=gemini-2.5-pro for stricter DSA judging (slower).

## Deploy (use it on your phone)
Vercel hosts the React frontend. The Spring Boot backend needs a host that runs Docker/Java (Render, Railway or Fly.io).

1. Push this folder to a GitHub repo (backend/ and frontend/ at the root).
2. Backend: new Web Service on Render (or Railway), root directory `backend`, runtime Docker.
   Environment variables:
   - GEMINI_API_KEY = your key
   - ACCESS_CODE = any passphrase (stops strangers from using your Gemini quota)
   - CORS_ORIGINS = https://your-app.vercel.app   (set after step 3, then redeploy)
3. Frontend: import the repo in Vercel, root directory `frontend`, framework Vite.
   Environment variable: VITE_API_URL = https://your-backend.onrender.com
4. Open the Vercel URL on your phone. The first request asks for your access code.

Free backend tiers usually sleep when idle, so the first request after a break can take about a minute.
