# API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All endpoints (except login/register) require an active session.

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "student@example.com",
  "password": "password123"
}
```

**Response (Success 200):**
```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "email": "student@example.com",
    "full_name": "Test Student",
    "role": "student"
  }
}
```

### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "password123",
  "full_name": "New User",
  "role": "student"
}
```

### Get Current User
```http
GET /auth/me
```

### Logout
```http
POST /auth/logout
```

---

## Exam Endpoints

### Get All Questions
```http
GET /exam/all-questions?page=1&per_page=20
```

**Response (200):**
```json
{
  "questions": [
    {
      "id": 1,
      "question_text": "What is 2+2?",
      "option_a": "3",
      "option_b": "4",
      "option_c": "5",
      "option_d": "6",
      "subject": "Math",
      "difficulty": "Easy"
    }
  ],
  "total": 10,
  "pages": 1,
  "current_page": 1
}
```

### Start Exam
```http
POST /exam/start
Content-Type: application/json

{
  "exam_id": 1
}
```

**Response (201):**
```json
{
  "exam": {
    "id": 1,
    "title": "Math Quiz",
    "description": "Basic math questions",
    "duration_minutes": 30,
    "total_questions": 5,
    "passing_percentage": 50.0
  },
  "questions": [...],
  "result_id": 123,
  "start_time": "2024-01-01T10:00:00",
  "duration_minutes": 30
}
```

### Submit Exam
```http
POST /exam/submit
Content-Type: application/json

{
  "result_id": 123,
  "answers": {
    "1": "A",
    "2": "B",
    "3": "C",
    "4": "D",
    "5": "A"
  }
}
```

**Response (200):**
```json
{
  "result": {
    "id": 123,
    "score": 80.0,
    "violations_count": 1,
    "status": "Suspicious"
  },
  "exam_status": "Suspicious",
  "performance": {
    "correct_answers": 4,
    "total_questions": 5,
    "score_percentage": 80.0,
    "violations": 1
  }
}
```

### Get Exam Result
```http
GET /exam/result/123
```

### Get My Results
```http
GET /exam/my-results
```

---

## Proctoring Endpoints

### Detect Face
```http
POST /proctoring/detect
Content-Type: application/json

{
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
  "result_id": 123
}
```

**Response (200):**
```json
{
  "status": "normal",
  "faces_detected": 1,
  "confidence": 0.95,
  "face_coordinates": [[100, 50, 200, 200]],
  "timestamp": "2024-01-01T10:05:30",
  "error": null
}
```

**Status Values:**
- `normal` - 1 face detected (expected)
- `no_face` - 0 faces detected (violation)
- `multiple_faces` - 2+ faces detected (violation)
- `error` - Processing error

### Get Proctoring Logs
```http
GET /proctoring/logs/123
```

**Response (200):**
```json
{
  "total_logs": 15,
  "violations": 2,
  "no_face_detections": 1,
  "multiple_faces_detections": 1,
  "logs": [
    {
      "id": 1,
      "user_id": 1,
      "event_type": "normal",
      "face_count": 1,
      "confidence": 0.92,
      "timestamp": "2024-01-01T10:00:05",
      "details": "Faces detected: 1"
    }
  ]
}
```

### Get Proctoring Summary
```http
GET /proctoring/summary/123
```

---

## Admin Endpoints (Teacher Only)

### Add Question
```http
POST /admin/add-question
Content-Type: application/json

{
  "question_text": "What is the capital of France?",
  "option_a": "London",
  "option_b": "Paris",
  "option_c": "Berlin",
  "option_d": "Madrid",
  "correct_answer": "B",
  "subject": "Geography",
  "difficulty": "Medium"
}
```

### Get My Questions
```http
GET /admin/questions?page=1&per_page=20
```

### Create Exam
```http
POST /admin/create-exam
Content-Type: application/json

{
  "title": "Geography Quiz",
  "description": "Test your geography knowledge",
  "duration_minutes": 30,
  "passing_percentage": 50.0,
  "question_ids": [1, 2, 3, 4, 5]
}
```

### Get My Exams
```http
GET /admin/exams
```

### Get Student Results
```http
GET /admin/student-results
```

**Response (200):**
```json
{
  "results": [
    {
      "result_id": 1,
      "student_name": "Alice Johnson",
      "student_email": "alice@example.com",
      "exam_title": "Math Quiz",
      "score": 85.0,
      "violations": 0,
      "status": "Normal",
      "submitted_at": "2024-01-01T10:30:00"
    }
  ],
  "total": 10
}
```

### Get Dashboard Statistics
```http
GET /admin/dashboard
```

**Response (200):**
```json
{
  "statistics": {
    "total_exams": 5,
    "total_questions": 50,
    "total_students": 25,
    "total_results": 30,
    "cheating_flagged": 2,
    "suspicious_activity": 5,
    "normal_results": 23
  }
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Missing required fields"
}
```

### 401 Unauthorized
```json
{
  "error": "Not authenticated"
}
```

### 403 Forbidden
```json
{
  "error": "Teacher access required"
}
```

### 404 Not Found
```json
{
  "error": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

---

## Response Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Not logged in |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Resource already exists |
| 500 | Server Error - Backend issue |

---

## Rate Limiting

Currently not implemented. For production, add rate limiting:
```python
from flask_limiter import Limiter
```

## CORS Settings

CORS is enabled for:
- `http://localhost:3000` (development)
- `http://127.0.0.1:3000` (development)

Update in `app.py` for production.

---

## Testing with cURL

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"password123"}' \
  -c cookies.txt
```

### Get Current User
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -b cookies.txt
```

### Start Exam
```bash
curl -X POST http://localhost:5000/api/exam/start \
  -H "Content-Type: application/json" \
  -d '{"exam_id":1}' \
  -b cookies.txt
```

---

## WebSocket (Future Enhancement)

Real-time notification system can be added using Flask-SocketIO:
```python
from flask_socketio import SocketIO, emit
```

---

**Last Updated**: May 2026
**API Version**: 1.0
