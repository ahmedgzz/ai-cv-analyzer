# Script de lancement des trois services d'AI CV Analyzer

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "       AI CV ANALYZER - Démarrage des Services            " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Microservice IA (Python / FastAPI)
Write-Host "[1/3] Lancement du microservice IA (FastAPI sur http://127.0.0.1:8001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "wsl -e sh -c 'export PYTHONPATH=/mnt/c/Users/ahmed/.gemini/antigravity-ide/scratch/ai-cv-analyzer/ai-service && /home/ahmed/.venv-cv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload'"

Start-Sleep -Seconds 2

# 2. Backend Laravel (PHP)
Write-Host "[2/3] Lancement du backend Laravel (sur http://127.0.0.1:8000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "wsl -e sh -c 'cd /mnt/c/Users/ahmed/.gemini/antigravity-ide/scratch/ai-cv-analyzer/backend && php artisan serve --host 127.0.0.1 --port 8000'"

Start-Sleep -Seconds 2

# 3. Frontend React (Vite)
Write-Host "[3/3] Lancement du frontend React (Vite sur http://localhost:5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host "==========================================================" -ForegroundColor Green
Write-Host " Tous les services sont en cours d'exécution !" -ForegroundColor Green
Write-Host " Rendez-vous sur : http://localhost:5173" -ForegroundColor Green
Write-Host " Compte de démonstration : demo@example.com / Password123!" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Green
