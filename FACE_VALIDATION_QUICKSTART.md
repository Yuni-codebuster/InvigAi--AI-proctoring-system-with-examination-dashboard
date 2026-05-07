# Face Validation - Quick Start Guide

## ⚡ Quick Setup

### 1. Reset Database (Fresh Installation)
```powershell
cd "C:\Users\chadh\OneDrive\Desktop\AI proctoring app\backend"

# Remove old database if exists
Remove-Item instance\* -Recurse -Force

# Initialize with new schema
python init_db.py
```

### 2. Start Backend
```powershell
cd "C:\Users\chadh\OneDrive\Desktop\AI proctoring app\backend"
.\venv\Scripts\Activate.ps1
python app.py
```
✅ Server runs at: http://localhost:5000

### 3. Start Frontend
```powershell
cd "C:\Users\chadh\OneDrive\Desktop\AI proctoring app\frontend"
npm start
```
✅ Frontend runs at: http://localhost:3000

---

## 🧪 Test the Feature

### Login
- Email: `student@example.com`
- Password: `student123`

### Start Test
1. Click "Start Test" on any BCA paper
2. **Face Validation Screen** appears ← **NEW FEATURE**
3. Capture your face
4. On success → Exam starts
5. Complete the exam normally

---

## 📸 Face Validation Tips

### ✅ For Success
- ✓ Good lighting from front
- ✓ Face centered in circle frame
- ✓ Look at camera directly
- ✓ No sunglasses/hat
- ✓ No other people in frame

### ❌ Common Issues
- ✗ "No face detected" → Move closer
- ✗ "Multiple faces" → Remove others
- ✗ "Low confidence" → Better lighting
- ✗ "Camera not accessible" → Allow permissions

---

## 🔧 Configuration (Optional)

### Change Confidence Level
**File**: `backend/routes/proctoring.py` (line 82)
```python
if confidence < 0.7:  # Change to 0.5 (easy) or 0.9 (strict)
```

### Change Face Count Rule
**File**: `backend/routes/proctoring.py` (line 75)
```python
if detection_result['faces_detected'] != 1:  # != 1 means "not 1"
```

---

## 📂 Files Changed

### Backend
```
backend/models.py                  ← Added face fields to Result
backend/routes/exam.py             ← Modified /start endpoint
backend/routes/proctoring.py       ← Added /validate-face endpoint
```

### Frontend
```
frontend/src/App.js                ← Added face-validation view
frontend/src/api.js                ← Added validateFace() method
frontend/src/components/Dashboard.js           ← Handle 403 error
frontend/src/components/FaceValidation.js      ← NEW COMPONENT
frontend/src/components/FaceValidation.css     ← NEW STYLES
```

---

## 🌐 API Endpoints

### Validate Face
```
POST http://localhost:5000/api/proctoring/validate-face
Content-Type: application/json

{
  "result_id": 123,
  "image": "data:image/jpeg;base64,..."
}
```

### Start Exam (Step 1 - Create Result)
```
POST http://localhost:5000/api/exam/start
Content-Type: application/json

{ "exam_id": 5 }

← Response: 403 (face validation required)
```

### Start Exam (Step 2 - With Face Validated)
```
POST http://localhost:5000/api/exam/start
Content-Type: application/json

{ "exam_id": 5, "result_id": 123 }

← Response: 200 (exam questions)
```

---

## 📊 Database

### New Columns in `results` Table
```sql
- face_validated (BOOLEAN, default=False)
- initial_face_image (BLOB/BINARY)
- face_validation_confidence (FLOAT, default=0.0)
```

Auto-created by `db.create_all()` in `init_db.py`

---

## 🚨 Troubleshooting

### Face Validation Component Not Showing
**Check**: 
- Frontend running on port 3000?
- Browser console for errors?
- Backend responding to requests?

**Fix**:
```powershell
# Restart backend
cd backend
python app.py

# Restart frontend
cd frontend
npm start
```

### Camera Not Working
**Check**: Browser permissions
1. Chrome → Settings → Privacy → Site Settings → Camera
2. Allow localhost:3000
3. Refresh page

### Face Not Detected
**Check**: 
- Lighting adequate?
- Face centered in frame?
- Move closer to camera?
- Try different lighting?

### Multiple Faces Error
**Fix**: Remove other people from camera view

---

## 🔄 Workflow Summary

```
EXAM FLOW WITH FACE VALIDATION:

Student Login
    ↓
Dashboard → Select Exam → Click "Start Test"
    ↓
Backend Creates Result (face_validated=False)
    ↓
Frontend Gets 403 + face_validation_required=true
    ↓
Show Face Validation Screen (NEW!)
    ↓
Student Captures Face Picture
    ↓
Backend Validates:
  - 1 face only? ✓
  - Confidence ≥ 70%? ✓
    ↓
Store Face Image + Set face_validated=True
    ↓
Student Clicks "Proceed" (Auto)
    ↓
Exam Questions Loaded
    ↓
Regular Exam Flow...
    ↓
Complete Exam → Results
```

---

## 📝 Test Cases

### Test 1: Valid Single Face ✅
- Setup: Good lighting, clear single face
- Expected: Validation succeeds in 2-3 seconds
- Result: Exam starts

### Test 2: No Face ❌
- Setup: Turn camera away from face
- Expected: "No face detected" error
- Result: Can retry

### Test 3: Multiple Faces ❌
- Setup: 2+ people in frame
- Expected: "Found 2 faces" error
- Result: Can retry after removing others

### Test 4: Poor Lighting ❌
- Setup: Very dim room
- Expected: "Confidence too low" error
- Result: Can retry with better lighting

### Test 5: Retry Flow ✅
- Setup: Get error, then fix issue
- Expected: Can retry without restarting
- Result: Eventually succeeds with correct setup

---

## 🎯 Success Criteria

✅ Face validation screen appears before exam
✅ Single face requirement working
✅ Confidence threshold working (70%+)
✅ Face image stored in database
✅ Error messages clear and helpful
✅ Retry mechanism functional
✅ Exam starts after validation
✅ Mobile-responsive UI

---

## 📞 Need Help?

### Check Logs
```bash
# Backend logs show validation details
python app.py

# Frontend console (F12) shows errors
```

### Common Fixes
1. **Restart Everything**
   ```
   Ctrl+C in both terminals
   Restart backend, then frontend
   ```

2. **Clear Frontend Cache**
   ```
   Ctrl+Shift+Delete → Clear browsing data
   Refresh page
   ```

3. **Reset Database**
   ```
   Delete backend/instance folder
   Run python init_db.py
   ```

---

## 📚 Documentation Files

- `FACE_VALIDATION_GUIDE.md` - Complete technical guide
- `IMPLEMENTATION_SUMMARY.md` - What was changed
- `QUICKSTART.md` - General setup
- `README.md` - Project overview

---

## ✨ Feature Highlights

🎥 **Real-time Face Detection** using MediaPipe
📸 **Image Storage** for identity verification
🔒 **Security Baseline** for proctoring
✅ **Clear Validation** (1 face, 70%+ confidence)
⚡ **Fast Processing** (<1 second)
📱 **Mobile Friendly** responsive design
♿ **Accessible** error messages and retry

---

**Last Updated**: May 5, 2026
**Status**: ✅ Ready to Use
