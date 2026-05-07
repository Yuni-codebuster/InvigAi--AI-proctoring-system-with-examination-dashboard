# Face Validation Feature

## Overview

The AI Proctoring System now requires candidates to validate their identity through face detection before starting any exam. This ensures proper identity verification and provides a baseline face image for proctoring comparisons during the exam.

## How It Works

### 1. **Exam Start Flow**
When a student clicks "Start Test":
- Backend creates a new `Result` record with `face_validated = False`
- Frontend receives a 403 error with `face_validation_required = true`
- Student is redirected to Face Validation screen

### 2. **Face Validation Screen**
The candidate must:
- **Position their face** within a circular frame
- **Ensure good lighting** on their face
- **Look directly at camera** without accessories (sunglasses, hats)
- Click **"Capture & Validate Face"** button

### 3. **Face Detection & Validation**
Backend checks:
- ✅ Exactly **1 face** detected (fails if 0, 2, or more)
- ✅ Face detection **confidence ≥ 70%** (good visibility required)
- ✅ Image stored in `Result.initial_face_image` as binary data
- ✅ Confidence saved in `Result.face_validation_confidence`
- ✅ Flag set: `Result.face_validated = True`

### 4. **Proceed to Exam**
Once validated:
- Frontend calls `POST /api/exam/start` with `result_id`
- Exam questions are loaded and displayed
- Camera monitoring begins for proctoring

## Technical Implementation

### Backend Changes

#### Models Update (`models.py`)
Added to `Result` model:
```python
face_validated = db.Column(db.Boolean, default=False)
initial_face_image = db.Column(db.LargeBinary)  # Binary image data
face_validation_confidence = db.Column(db.Float, default=0.0)
```

#### New Endpoint (`routes/proctoring.py`)
```
POST /api/proctoring/validate-face
```
**Request:**
```json
{
  "result_id": 123,
  "image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABA..."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Face validation successful",
  "confidence": 0.92,
  "result_id": 123
}
```

**Error Response (400):**
```json
{
  "success": false,
  "error": "Please ensure exactly one face is visible. Found 2 face(s).",
  "faces_detected": 2,
  "required": 1
}
```

#### Updated Exam Endpoint (`routes/exam.py`)
`POST /api/exam/start` now:
- Checks if `result_id` is provided
- If not, creates new `Result` with `face_validated = False`
- Returns 403 with `face_validation_required = true`
- After validation with result_id, returns exam questions

### Frontend Changes

#### New Component (`components/FaceValidation.js`)
Handles the face capture and validation UI:
- Video feed from webcam
- Circular frame guide for face positioning
- Instructions and status messages
- Success/error handling
- Automatic progression to exam

#### Updated Components
1. **App.js**: Added face-validation view and state management
2. **Dashboard.js**: Catches 403 errors and redirects to face validation
3. **api.js**: Added `proctoringAPI.validateFace()` method

## Configuration & Adjustments

### Minimum Confidence Level
Edit `routes/proctoring.py` line ~80:
```python
if confidence < 0.7:  # Change 0.7 to desired threshold
```
- 0.5 = Very lenient, may accept poor quality
- 0.7 = Balanced (default)
- 0.9 = Very strict, good lighting required

### Allowed Faces
Edit `routes/proctoring.py` line ~75:
```python
if detection_result['faces_detected'] != 1:  # Change != 1 for other rules
```
Current: Exactly 1 face required

### Error Messages
Customize error messages in `routes/proctoring.py`:
- Line ~77: "exactly one face"
- Line ~82: "Face detection confidence too low"

## Usage Example

### Student Journey
1. Student logs in → Goes to Dashboard
2. Clicks "Start Test" on BCA Sample Paper
3. Redirected to Face Validation screen
4. Captures face image
5. System validates and confirms
6. Redirected to exam questions
7. Exam proctoring begins

### Teacher Verification
Teachers can view validation details in proctoring reports:
- `Face Validated`: Yes/No
- `Validation Confidence`: 87%
- `Initial Face Captured`: Yes

## Troubleshooting

### Issue: "Camera not accessible"
- **Solution**: Ensure camera permissions are granted in browser
- Browser > Settings > Privacy > Camera > Allow

### Issue: "Multiple faces detected"
- **Solution**: Only one person should be in frame
- Move others out of camera view

### Issue: "Face detection confidence too low"
- **Solution**: Improve lighting and position face more centrally
- Ensure face occupies ~30-40% of frame

### Issue: "No face detected"
- **Solution**: Check lighting and camera positioning
- Ensure camera can see your full face

## Database Migration

When updating existing installations:
1. Run `python init_db.py` to create new columns
2. New `Result` records will have face validation enabled
3. Existing results remain unchanged

## Security Considerations

1. **Image Storage**: Face images stored as binary in database
2. **HTTPS**: Ensure all endpoints use HTTPS in production
3. **Face Comparison**: Can be enhanced with facial recognition for liveness detection
4. **Database**: Consider encrypting the `initial_face_image` field

## Future Enhancements

1. **Face Liveness Detection**: Prevent spoofing with video/photos
2. **Continuous Face Comparison**: Compare current face to initial capture
3. **Facial Recognition**: AI-powered identity verification
4. **Multi-factor Validation**: Combine with ID verification
5. **Face Mask Detection**: Detect if face is obscured

## API Integration

### Full Exam Start Flow
```
1. POST /api/exam/start { exam_id: 5 }
   → Response: 403 { face_validation_required: true, result_id: 123 }

2. POST /api/proctoring/validate-face { result_id: 123, image: "base64..." }
   → Response: 200 { success: true }

3. POST /api/exam/start { exam_id: 5, result_id: 123 }
   → Response: 200 { exam, questions, result_id }
```

## Files Modified

### Backend
- `models.py` - Added face validation fields to Result model
- `routes/exam.py` - Updated /start endpoint to require face validation
- `routes/proctoring.py` - Added /validate-face endpoint

### Frontend
- `components/FaceValidation.js` - New component for face validation UI
- `components/FaceValidation.css` - Styling for face validation
- `components/Dashboard.js` - Handle face validation redirect
- `components/App.js` - Added face-validation view
- `api.js` - Added validateFace API method

## Testing

### Manual Testing
1. **Valid Face**: Position single clear face, capture → Should pass
2. **Multiple Faces**: Position 2 people in frame → Should fail
3. **No Face**: Turn camera away → Should fail
4. **Poor Lighting**: Dim lights → May fail if confidence < 70%
5. **Sunglasses/Hat**: Wear accessories → May affect confidence

### Automated Testing
```bash
# Test face validation endpoint
curl -X POST http://localhost:5000/api/proctoring/validate-face \
  -H "Content-Type: application/json" \
  -d '{
    "result_id": 1,
    "image": "data:image/jpeg;base64,..."
  }'
```

---

**Last Updated**: May 5, 2026
