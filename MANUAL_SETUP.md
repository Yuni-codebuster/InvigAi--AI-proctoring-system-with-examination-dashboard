# Manual Setup Instructions (Simple & Direct)

## Step 1: Check Python Installation

Open PowerShell and run:
```powershell
python --version
```

**If this shows a version number (like Python 3.10.5)** → Python is installed ✅
**If it says "not found"** → You need to [install Python first](https://www.python.org/downloads/)

---

## Step 2: Backend Setup

Run these commands **one by one** in the same PowerShell window:

```powershell
# Navigate to backend folder
cd "C:\Users\chadh\OneDrive\Desktop\AI proctoring app\backend"

# Create virtual environment
python -m venv venv

# Activate it (for Windows PowerShell)
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Initialize database
python init_db.py

# Start Flask server
python app.py
```

**If you see this message, it worked:**
```
Starting AI Proctoring System Backend...
Server running at http://localhost:5000
```

Keep this window open! ✅

---

## Step 3: Frontend Setup

Open a **NEW PowerShell window** and run:

```powershell
# Navigate to frontend folder
cd "C:\Users\chadh\OneDrive\Desktop\AI proctoring app\frontend"

# Install dependencies (only first time)
npm install

# Start React server
npm start
```

**Browser should open automatically to http://localhost:3000** ✅

---

## Step 4: Login & Test

### Test Credentials:
- **Email**: `student@example.com`
- **Password**: `student123`

OR

- **Email**: `teacher@example.com`
- **Password**: `teacher123`

---

## If Something Goes Wrong

### Error: "Python not found"
→ Python is not installed. Download from https://www.python.org/downloads/

### Error: "Module pip not found"
→ Try: `python -m pip install -r requirements.txt`

### Error: "npm not found"
→ Node.js not installed. Download from https://nodejs.org/

### Error: "Port 5000 already in use"
→ Another app is using that port. Kill it with:
```powershell
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Error: "venv not found"
→ Make sure you're in the backend folder and ran `python -m venv venv` first

---

## Quick Troubleshooting Checklist

- [ ] Python 3.8+ installed? (`python --version`)
- [ ] Node.js installed? (`node --version`)
- [ ] You're in `/backend` folder when activating venv?
- [ ] Using `.\venv\Scripts\Activate.ps1` (with `.\` prefix)?
- [ ] Both PowerShell windows open (backend + frontend)?
- [ ] Flask running on port 5000?
- [ ] React running on port 3000?

---

**That's it! Just follow the steps above.** 🎉
