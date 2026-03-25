@echo off
chcp 65001 >nul
echo ===================================================
echo AuraVoice TTS - Stoppen
echo ===================================================
echo.
echo Stoppe Container (ohne sie zu loeschen)...
docker-compose stop
echo.
echo [ERFOLG] Container wurden gestoppt.
pause
