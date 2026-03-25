@echo off
chcp 65001 >nul
echo ===================================================
echo AuraVoice TTS - Reset (Stoppen und Loeschen)
echo ===================================================
echo.
echo WARNUNG: Dies stoppt und loescht die Container und das Netzwerk.
echo (Ihre generierten Audios und die Datenbank bleiben in den Volumes erhalten).
echo.
pause
echo.
echo Loesche Container...
docker-compose down
echo.
echo [ERFOLG] Container wurden geloescht. Sie koennen start.bat ausfuehren, um sie neu zu erstellen.
pause
