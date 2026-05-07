# System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                     STUDENT / TEACHER BROWSER                   │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │          React Frontend (Port 3000)                      │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │ LoginPage  │ Dashboard  │ ExamPage  │ ResultPage   │  │  │
│  │  ├────────────────────────────────────────────────────┤  │  │
│  │  │ Camera API │ WebRTC │ Fetch/Axios API Calls       │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            │                                    │
│                  HTTP/HTTPS │ REST API                          │
│                            ▼                                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│              Flask Backend (Port 5000)                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  /api/auth        │  /api/exam       │  /api/proctoring │  │
│  │  /api/admin       │  (Routes & APIs)                     │  │
│  ├──────────────────────────────────────────────────────────┤  │
│  │ Models & Database Layer (SQLAlchemy ORM)                │  │
│  │ ├─ User (Students/Teachers)                             │  │
│  │ ├─ Question, Exam, ExamQuestion                         │  │
│  │ ├─ Result, StudentAnswer                                │  │
│  │ └─ ProctorLog (Face detection events)                   │  │
│  ├──────────────────────────────────────────────────────────┤  │
│  │ Business Logic                                           │  │
│  │ ├─ Authentication & Session Management                  │  │
│  │ ├─ Exam Management                                      │  │
│  │ ├─ Face Detection (OpenCV + Haar Cascade)               │  │
│  │ ├─ Violation Detection (Rule-based)                     │  │
│  │ └─ Result Scoring                                       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                            │                                    │
│                  Read/Write │                                   │
│                            ▼                                    │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  SQLite Database (proctoring_system.db)                  │  │
│  │  Users  │ Questions │ Exams │ Results │ ProctorLogs     │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Component Interaction Flow

### Student Exam Flow

```
1. REGISTRATION/LOGIN
   Student → React Form → API (/auth/register, /auth/login) → Database

2. DASHBOARD
   Student → Dashboard Component → API (/exam/my-results) → Display Results

3. EXAM START
   Student → Select Exam → API (/exam/start) → Create Result Record → Get Questions

4. EXAM IN PROGRESS
   ┌─────────────────────────────────────────────────┐
   │ ExamPage Component                              │
   ├─────────────────────────────────────────────────┤
   │                                                 │
   │ ┌─────────────┐     ┌──────────────────────┐   │
   │ │ Question    │     │ Camera + Face        │   │
   │ │ Display     │     │ Detection            │   │
   │ │             │     │                      │   │
   │ │ User picks  │────▶│ Every 2 seconds:     │   │
   │ │ answer      │     │ - Capture frame      │   │
   │ │             │     │ - Base64 encode      │   │
   │ │ Timer runs  │     │ - Send to backend    │   │
   │ │             │     │ - Log detection      │   │
   │ └─────────────┘     └──────────────────────┘   │
   │        │                      │                │
   │        └──────────────────────┘                │
   │             |                                  │
   │             ▼                                  │
   │   API (/exam/submit) & (/proctoring/detect)   │
   └─────────────────────────────────────────────────┘

5. EXAM SUBMISSION
   - All answers submitted
   - Score calculated (correct_answers / total_questions)
   - Violations counted from ProctorLogs
   - Final status determined: Normal → Suspicious → Cheating

6. RESULT DISPLAY
   Student → API (/exam/result/{id}) → Display Result Page
            ← Timeline, Logs, Score, Proctoring Summary
```

## Face Detection Pipeline

```
┌──────────────────────────────────────────────────────┐
│ Browser → getUserMedia() → Canvas (320x240)          │
│                            │                         │
│                            ▼                         │
│                    Canvas.toDataURL()                │
│                    (Base64 JPEG)                     │
│                            │                         │
│ ═════════════════════════════════════════════════════│
│                   HTTP POST Request                  │
│ ═════════════════════════════════════════════════════│
│                            │                         │
│                            ▼                         │
│ Flask Backend: /proctoring/detect                   │
│                            │                         │
│      ┌──────────────────────┴──────────────────────┐ │
│      │                                             │ │
│      ▼                                             ▼ │
│ Base64 Decode                           Haar Cascade  │
│ to OpenCV Image                         Classifier    │
│      │                                             │  │
│      └──────────────────┬──────────────────────────┘  │
│                         │                            │
│                         ▼                            │
│                  Face Detection                     │
│                  Returns: Rectangles                │
│                            │                        │
│      ┌─────────────────────┴──────────────────────┐  │
│      │                                            │  │
│      ▼                                            ▼  │
│   Count Faces                              Calculate  │
│   0 → "no_face"                            Confidence │
│   1 → "normal"                             (0-1)      │
│   2+ → "multiple_faces"                              │
│      │                                            │  │
│      └─────────────────────┬──────────────────────┘  │
│                            │                        │
│                            ▼                        │
│  Create ProctorLog Entry                          │
│  - event_type (status)                            │
│  - face_count                                     │
│  - confidence                                     │
│  - timestamp                                      │
│                            │                      │
│ ═════════════════════════════════════════════════════│
│              JSON Response to Frontend             │
│ ═════════════════════════════════════════════════════│
│                            │                      │
│                            ▼                      │
│ Browser: Display Log Entry & Update Violations   │
└──────────────────────────────────────────────────────┘
```

## Database Schema Relationships

```
┌─────────────┐
│    User     │
├─────────────┤
│ id (PK)     │
│ email       │
│ password    │
│ full_name   │
│ role        │
└─────────────┘
    │    │
    │    └────────────────────────┐
    │                             │
    │ 1:N                      1:N│
    ▼                             ▼
┌──────────────┐           ┌─────────────┐
│  Question    │           │    Exam     │
├──────────────┤           ├─────────────┤
│ id (PK)      │◀────┐     │ id (PK)     │
│ question_txt │     │     │ title       │
│ option_a,b.. │     │     │ description │
│ correct_ans  │     │ N:M │ duration    │
│ created_by   │     │     │ created_by  │
└──────────────┘     │     └─────────────┘
          │          │          │
          │      ┌────────────┐ │
          │      │ExamQuestion│ │
          │      └────────────┘ │
          │                     │
          │                  1:N│
          │                     ▼
          │            ┌───────────────┐
          │            │    Result     │
          │            ├───────────────┤
          │            │ id (PK)       │
          │            │ user_id (FK)  │
          │            │ exam_id (FK)  │
          │            │ score         │
          │            │ violations    │
          │            │ status        │
          │            └───────────────┘
          │                 │  1:N
          │                 ▼
          │        ┌──────────────────┐
          │        │ StudentAnswer    │
          │        ├──────────────────┤
          │        │ id (PK)          │
          │        │ result_id (FK)   │
          │        │ question_id (FK)─┘
          │        │ selected_answer  │
          │        │ is_correct       │
          │        └──────────────────┘
          │
          └──────────────────────┐
                                 │
                            1:N  │
                                 ▼
                        ┌──────────────────┐
                        │   ProctorLog     │
                        ├──────────────────┤
                        │ id (PK)          │
                        │ user_id (FK)─────┘
                        │ result_id (FK)   │
                        │ event_type       │
                        │ face_count       │
                        │ confidence       │
                        │ timestamp        │
                        └──────────────────┘
```

## Data Flow: Face Detection Event

```
1. Frontend captures frame every 2 seconds

2. Frame Encoding:
   Canvas (320x240) → JPEG → Base64 String
   
3. HTTP POST to /proctoring/detect:
   {
     "image": "data:image/jpeg;base64,...",
     "result_id": 123
   }

4. Backend Processing:
   a. Base64 → Decode
   b. Decode → OpenCV Mat
   c. OpenCV Mat → Grayscale conversion
   d. Grayscale → Haar Cascade detection
   e. Detected faces → Count

5. Decision Logic:
   if faces == 0:
       status = "no_face"         ⚠️ VIOLATION
       confidence = 0.0
   elif faces == 1:
       status = "normal"          ✓ NORMAL
       confidence = face_area * 2
   else:  # faces > 1
       status = "multiple_faces"  ⚠️ VIOLATION
       confidence = 0.5

6. Log Creation:
   ProctorLog(
       user_id=session_user_id,
       result_id=123,
       event_type=status,
       face_count=faces,
       confidence=confidence,
       timestamp=now,
       details=f"Faces detected: {faces}"
   )

7. Response to Frontend:
   {
     "status": "normal|no_face|multiple_faces",
     "faces_detected": 0|1|2+,
     "confidence": 0.0-1.0,
     "face_coordinates": [[x,y,w,h], ...],
     "timestamp": "2024-01-01T10:00:05",
     "error": null
   }

8. Violation Determination (at exam submission):
   violation_count = ProctorLog.filter(
       result_id=123,
       event_type!="normal"
   ).count()
   
   if violation_count == 0:
       status = "Normal"
   elif violation_count <= 3:
       status = "Suspicious"
   else:
       status = "Cheating"
```

## Exam Result Status Determination

```
Event Detection During Exam
        │
        ▼
ProctorLog entries created
        │
        ▼
Violation Count = ProctorLogs where event_type != 'normal'
        │
        ├─────────────────────┬──────────────────┬─────────────┐
        │                     │                  │             │
        ▼                     ▼                  ▼             ▼
    0 violations       1-3 violations      4+ violations    
        │                     │                  │
        ▼                     ▼                  ▼
    Status =            Status =            Status =
    "Normal"         "Suspicious"          "Cheating"
        │                     │                  │
        ▼                     ▼                  ▼
    ✓ No issues      ⚠️ Review needed     ✗ Flag for review
    Clean exam       Some violations      Multiple violations
```

## API Request-Response Cycle

### Example: Face Detection

**Request:**
```
POST /api/proctoring/detect
Authorization: Session (automatic cookie)

REQUEST BODY (JSON):
{
  "image": "data:image/jpeg;base64,/9j/...",
  "result_id": 5
}
```

**Backend Processing:**
1. Validate session (user logged in)
2. Decode base64 image
3. Import into OpenCV
4. Convert to grayscale
5. Apply Haar Cascade
6. Count faces
7. Determine status
8. Create database log
9. Return response

**Response:**
```
HTTP 200 OK

RESPONSE BODY (JSON):
{
  "status": "normal",
  "faces_detected": 1,
  "confidence": 0.92,
  "face_coordinates": [[x, y, w, h]],
  "timestamp": "2024-01-01T10:00:05.123456",
  "error": null
}
```

**Frontend Update:**
1. Receive response
2. Update violation counter
3. Display log entry
4. Continue monitoring

---

**Architectural Highlights:**
- ✓ Stateless API (session-based auth)
- ✓ Modular components
- ✓ Clear separation of concerns
- ✓ Scalable database schema
- ✓ Real-time monitoring possible
- ✓ Explainable decision-making (rule-based)
-✓ No image storage (privacy-preserving)
