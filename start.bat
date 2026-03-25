@echo off
chcp 65001 >nul
echo ===================================================
echo AuraVoice TTS - Setup und Start
echo ===================================================

:: 1. Check if Docker is installed
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [FEHLER] Docker ist nicht installiert oder nicht im PATH.
    echo Bitte installieren Sie Docker Desktop: https://www.docker.com/products/docker-desktop/
    pause
    exit /b
)

:: 2. Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [FEHLER] Docker laeuft nicht. Bitte starten Sie Docker Desktop und warten Sie einen Moment.
    pause
    exit /b
)

:: Check if .env exists
if not exist .env (
    echo [HINWEIS] .env Datei fehlt. Erstelle eine Vorlage aus .env.example...
    copy .env.example .env
    echo [WICHTIG] Bitte tragen Sie Ihren GEMINI_API_KEY in die .env Datei ein und starten Sie das Skript erneut.
    pause
    exit /b
)

:: 3. Check if the app is already installed / container exists
FOR /F "tokens=*" %%i IN ('docker ps -a -q -f name^=auravoice-tts') DO SET CONTAINER_ID=%%i

if "%CONTAINER_ID%"=="" (
    echo [INFO] Erstinstallation erkannt. Baue Images und starte Container...
    :: 4. If not installed: run docker-compose setup
    docker-compose up -d --build
) else (
    echo [INFO] Container existiert bereits. Starte Anwendung...
    :: 5. If already installed: directly start the application
    docker start auravoice-tts
)

if %errorlevel% neq 0 (
    echo [FEHLER] Beim Starten des Containers ist ein Fehler aufgetreten.
    echo Bitte ueberpruefen Sie die Docker-Logs fuer weitere Details.
    pause
    exit /b
)

echo [ERFOLG] AuraVoice TTS laeuft erfolgreich!
echo.
echo [INFO] Oeffne Browser...

:: 6. Automatically open the UI in the browser after startup
timeout /t 3 >nul
start http://localhost:3000

pause
