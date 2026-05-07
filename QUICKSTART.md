# Quick Start Guide

## 🚀 Getting Started in 5 Minutes

### Option 1: Automatic Setup (Recommended)

#### On Windows:
```bash
cd "AI proctoring app"
setup.bat
```

#### On macOS/Linux:
```bash
cd "AI proctoring app"
bash setup.sh
```

### Option 2: Manual Setup

#### Terminal 1 - Backend Setup:
```bash
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Initialize database (creates sample data)
python init_db.py

# Start Flask server
python app.py
```

#### Terminal 2 - Frontend Setup:
```bash
cd frontend

# Install dependencies
npm install

# Start React server
npm start
```

## ✅ Verification

- **Backend**: Open http://localhost:5000/api/health
  - Should return: `{"status": "healthy", "message": "AI Proctoring System is running"}`

- **Frontend**: Open http://localhost:3000
  - Should load the login page

## 🔐 Test Credentials

After running `init_db.py`, you can login with:

**Teacher Account:**
- Email: `teacher@example.com`
- Password: `teacher123`

**Student Account:**
- Email: `student@example.com`
- Password: `student123`

## 📋 What to Do First

1. **Login as Teacher**: Create more questions
2. **Create an Exam**: Select questions to create an exam
3. **Login as Student**: Take the exam
4. **View Results**: Check proctoring report

## 🎥 Camera Setup

- Allow camera access when prompted
- Ensure good lighting
- Position webcam at eye level
- No need to upload images - face detection happens locally on backend

## 🐛 Troubleshooting

**Port Already in Use?**
```bash
# Kill process on port 5000 (Flask)
lsof -ti:5000 | xargs kill -9

# Kill process on port 3000 (React)
lsof -ti:3000 | xargs kill -9

# On Windows, use:
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

**Database Error?**
```bash
# Delete the database file and restart
rm backend/proctoring_system.db
python backend/init_db.py
```

**Module Not Found?**
```bash
# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
npm install --force
```

## 📚 Key Files to Explore

- **Backend Logic**: `backend/routes/proctoring.py` (face detection)
- **Face Detection**: `backend/utils/face_detection.py` (Haar Cascade)
- **Database Models**: `backend/models.py` (schema)
- **Frontend UI**: `frontend/src/components/ExamPage.js` (exam interface)
- **API Client**: `frontend/src/api.js` (HTTP requests)

## 🎉 Next Steps

1. Explore the teacher panel to create questions
2. Try taking an exam as a student
3. Review the results and proctoring reports
4. Customize the styling in CSS files
5. Add more advanced features (see README.md for ideas)

---

**Happy Testing!** 🎓
