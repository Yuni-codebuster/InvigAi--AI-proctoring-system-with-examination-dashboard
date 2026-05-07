# AI-Based Online Proctoring Examination System

A complete web-based examination system with AI-powered proctoring using face detection, built with React (frontend) and Flask (backend).

## Features

✅ **User Authentication**: Student and Teacher login/registration
✅ **Real-time Face Detection**: AI-powered Haar Cascade classifier
✅ **Exam Management**: Create, manage, and conduct exams
✅ **Live Monitoring**: Webcam-based proctoring during exams
✅ **Rule-Based Flagging**: Transparent violation detection system
✅ **Result Analysis**: Comprehensive exam results and proctoring reports
✅ **Teacher Panel**: Create questions, manage exams, view student results
✅ **Responsive UI**: Mobile-friendly Bootstrap-based design

## Tech Stack

### Frontend
- **React 18** - UI library
- **Bootstrap 5** - CSS framework
- **Axios** - HTTP client
- **React Router** - Navigation

### Backend
- **Flask** - Web framework
- **SQLAlchemy** - ORM
- **OpenCV** - Computer vision (face detection)
- **SQLite** - Database

### AI/CV
- **Haar Cascade Classifier** (Viola-Jones algorithm) - Face detection
- **OpenCV** - Image processing

## Project Structure

```
AI proctoring app/
├── backend/
│   ├── app.py                 # Main Flask application
│   ├── config.py              # Configuration settings
│   ├── models.py              # Database models
│   ├── requirements.txt        # Python dependencies
│   ├── routes/
│   │   ├── auth.py            # Authentication routes
│   │   ├── exam.py            # Exam routes
│   │   ├── proctoring.py      # Proctoring/face detection routes
│   │   └── admin.py           # Teacher/admin routes
│   ├── utils/
│   │   └── face_detection.py  # OpenCV face detection logic
│   └── proctoring_system.db   # SQLite database (auto-created)
│
├── frontend/
│   ├── public/
│   │   └── index.html         # HTML template
│   ├── src/
│   │   ├── index.js           # React entry point
│   │   ├── App.js             # Main app component
│   │   ├── App.css            # Global styles
│   │   ├── api.js             # API client
│   │   └── components/
│   │       ├── LoginPage.js   # User authentication
│   │       ├── Dashboard.js   # Student dashboard
│   │       ├── ExamPage.js    # Exam interface with webcam
│   │       ├── ResultPage.js  # Result display
│   │       ├── AdminPanel.js  # Teacher management panel
│   │       └── (CSS files)
│   └── package.json           # Node dependencies
│
└── README.md                  # This file
```

## Database Schema

### Users Table
- `id` - Primary key
- `email` - Unique email
- `password` - Hashed password
- `full_name` - User's full name
- `role` - 'student' or 'teacher'
- `created_at` - Registration timestamp

### Questions Table
- `id` - Primary key
- `question_text` - MCQ question
- `option_a, option_b, option_c, option_d` - 4 options
- `correct_answer` - A/B/C/D
- `subject` - Question subject
- `difficulty` - Easy/Medium/Hard
- `created_by` - Teacher ID (FK)

### Exams Table
- `id` - Primary key
- `title` - Exam name
- `description` - Exam details
- `duration_minutes` - Time limit
- `total_questions` - Number of questions
- `passing_percentage` - Pass criteria
- `created_by` - Teacher ID (FK)

### Results Table
- `id` - Primary key
- `user_id` - Student ID (FK)
- `exam_id` - Exam ID (FK)
- `started_at` - Exam start time
- `submitted_at` - Exam submission time
- `correct_answers` - Number of correct answers
- `score` - Percentage score
- `violations_count` - Number of violations
- `status` - Normal/Suspicious/Cheating

### ProctorLogs Table
- `id` - Primary key
- `user_id` - Student ID (FK)
- `result_id` - Result ID (FK)
- `event_type` - no_face/multiple_faces/normal
- `face_count` - Number of faces detected
- `confidence` - Detection confidence (0-1)
- `timestamp` - Event timestamp
- `details` - Event details

## Installation & Setup

### Prerequisites
- Python 3.8+ installed
- Node.js 14+ installed
- npm or yarn
- Webcam for testing proctoring

### Step 1: Clone/Setup Backend

```bash
# Navigate to backend directory
cd "AI proctoring app\backend"

# Create a virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Run Flask server (this auto-creates the database)
python app.py
```

Server will run at `http://localhost:5000`

### Step 2: Setup Frontend

```bash
# Navigate to frontend directory
cd "AI proctoring app\frontend"

# Install dependencies
npm install

# Start React development server
npm start
```

Frontend will run at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Exams
- `GET /api/exam/all-questions` - Get all questions (paginated)
- `POST /api/exam/start` - Start an exam
- `POST /api/exam/submit` - Submit exam answers
- `GET /api/exam/result/{id}` - Get exam result
- `GET /api/exam/my-results` - Get user's results

### Proctoring
- `POST /api/proctoring/detect` - Face detection (receives base64 image)
- `GET /api/proctoring/logs/{result_id}` - Get violation logs
- `GET /api/proctoring/summary/{result_id}` - Get proctoring summary

### Admin (Teacher)
- `POST /api/admin/add-question` - Create question
- `GET /api/admin/questions` - Get teacher's questions
- `POST /api/admin/create-exam` - Create exam
- `GET /api/admin/exams` - Get teacher's exams
- `GET /api/admin/student-results` - Get student results
- `GET /api/admin/dashboard` - Get dashboard statistics

## Face Detection Logic

### Algorithm: Haar Cascade Classifier (Viola-Jones)
- **0 Faces Detected**: 🚩 Flag - "No Face Detected"
- **1 Face Detected**: ✓ Normal - "Normal behavior"
- **2+ Faces Detected**: 🚩 Flag - "Multiple Faces Detected"

Each detection generates a log entry with:
- Event type
- Face count
- Confidence score (0-1)
- Timestamp
- Additional details

### Violation Scoring
```
No violations: Status = "Normal"
1-3 violations: Status = "Suspicious"
4+ violations: Status = "Cheating"
```

## Usage Guide

### For Students

1. **Register/Login**: Create an account with student role
2. **Dashboard**: View available exams
3. **Start Exam**: 
   - Allow camera access when prompted
   - Face detection starts automatically
   - Answer MCQ questions within time limit
4. **Submit**: Review answers and submit
5. **Results**: View score and proctoring report

### For Teachers

1. **Register/Login**: Create an account with teacher role
2. **Teacher Panel** (from dashboard sidebar):
   - **Dashboard**: View statistics
   - **Questions**: Create MCQ questions
   - **Exams**: Create exams from questions
   - **Results**: View all student results

## Features in Detail

### Real-time Face Detection
- Captures frames from webcam every 2 seconds
- Sends to backend for Haar Cascade detection
- Logs all detection events
- Non-intrusive (no storage of images)

### Exam Timer
- Countdown timer in exam interface
- Auto-submit when time ends
- Visual warning in final minute

### Violation Detection
- **Rule-based system** (explainable AI)
- No complex scoring
- Transparent violation reasons
- Complete audit trail

### Result Analysis
- Score percentage
- Correct answer count
- Violation count and types
- Timeline of all events
- Final status badge

## Configuration

Edit `backend/config.py` to customize:

```python
# Database location
SQLALCHEMY_DATABASE_URI = 'sqlite:///proctoring_system.db'

# Face detection settings
FACE_DETECTION_THRESHOLD = 0.5
NO_FACE_TIMEOUT = 30  # seconds

# Session duration
PERMANENT_SESSION_LIFETIME = timedelta(hours=24)
```

## Troubleshooting

### Camera Not Working
- Check browser permissions (allow camera)
- Ensure no other app is using the webcam
- Try a different browser (Chrome recommended)

### Face Detection Not Detecting
- Ensure good lighting
- Camera should have clear view of face
- Move webcam closer for better detection

### Database Error
- Delete `proctoring_system.db` to reset
- Re-run Flask server to recreate database

### CORS Error
- Ensure Flask is running on port 5000
- Ensure React is running on port 3000
- Check CORS configuration in `app.py`

## Future Enhancements

- [ ] Eye movement tracking
- [ ] Attention score calculation
- [ ] Audio/sound alerts for violations
- [ ] Screenshot capture on violations
- [ ] Keyboard/mouse activity tracking
- [ ] Advanced ML models for behavior analysis
- [ ] Mobile app (React Native)
- [ ] Proctored exam scheduling
- [ ] Plagiarism detection
- [ ] Analytics dashboard

## Testing

### Test Credentials

**Student Account:**
- Email: `student@test.com`
- Password: `password123`

**Teacher Account:**
- Email: `teacher@test.com`
- Password: `password123`

(Create these through the registration form)

## Performance Notes

- **Detection frequency**: Every 2 seconds (adjustable)
- **Database**: SQLite suitable for small deployments
- **Scaling**: Use PostgreSQL + Redis for production
- **Image processing**: OpenCV is lightweight (~150ms per frame)

## Security Considerations

- ✓ Password hashing (SHA256)
- ✓ Session-based authentication
- ✓ CSRF protection ready
- ✓ Input validation
- For production:
  - Use HTTPS
  - Implement rate limiting
  - Add 2FA authentication
  - Use environment variables for secrets
  - Implement proper JWT tokens

## License

This project is created for educational purposes as a final-year BCA project.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review API documentation
3. Check console/terminal for error messages
4. Verify all dependencies are installed

## Authors

AI Proctoring System - Educational Project

---

**Last Updated**: May 2026
**Version**: 1.0.0
