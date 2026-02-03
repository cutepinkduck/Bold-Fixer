@echo off
title Bold Fixer
echo Bold Fixer를 실행합니다...
echo.

python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [오류] Python을 찾을 수 없습니다.
    echo Python이 설치되어 있는지, PATH에 추가되어 있는지 확인해주세요.
    echo.
    echo 설치: https://www.python.org/downloads/
    pause
    exit /b
)

python start.py
if %errorlevel% neq 0 (
    echo.
    echo 실행 중 오류가 발생했습니다.
    pause
)
