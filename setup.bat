@echo off
REM Quick setup script for Windows

echo ============================================
echo AI Proctoring System - Setup Script
echo ============================================

REM Setup Backend
echo.
echo Setting up Backend...
cd backend

REM Create virtual environment
python -m venv venv
call venv\Scripts\activate.bat

REM Install dependencies
pip install -r requirements.txt

REM Initialize database
python init_db.py

echo.
echo OK Backend setup complete!
echo Run: cd backend ^&^& venv\Scripts\activate.bat ^&^& python app.py

REM Go back to root
cd ..

REM Setup Frontend
echo.
echo Setting up Frontend...
cd frontend

REM Install dependencies
call npm install

echo.
echo OK Frontend setup complete!
echo Run: cd frontend ^&^& npm start

echo.
echo ============================================
echo OK Setup Complete!
echo ============================================
echo.
echo To start the application:
echo 1. Terminal 1: cd backend ^&^& venv\Scripts\activate.bat ^&^& python app.py
echo 2. Terminal 2: cd frontend ^&^& npm start
echo.
echo Frontend: http://localhost:3000
echo Backend: http://localhost:5000
echo.
