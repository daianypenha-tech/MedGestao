@echo off
title MedGestao - Controle e Reposicao de Remedios
echo ========================================================
echo       MEDGESTAO - SISTEMA DE CONTROLE DE REMEDIOS
echo ========================================================

where python >nul 2>nul
if errorlevel 1 (
    echo Python nao encontrado. Abrindo o sistema direto do arquivo...
    start "" "%~dp0index.html"
    pause
    exit /b
)

echo Iniciando servidor local na porta 8080...
start "" /b python -m http.server 8080

rem Aguarda o servidor subir antes de abrir o navegador
timeout /t 2 /nobreak >nul
start "" "http://localhost:8080"

echo.
echo Sistema aberto no navegador em http://localhost:8080
echo Servidor rodando. Feche esta janela para encerrar.
pause >nul
