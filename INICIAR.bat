@echo off
setlocal
chcp 65001 >nul
title PLAYER - criar jogos
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (echo Python nao encontrado. & pause & exit /b 1)
start "" /min py -3 "%~dp0PROGRAMA_V1\desktop.py"
exit /b 0
