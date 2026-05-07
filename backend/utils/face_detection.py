import cv2
import numpy as np
import base64
from io import BytesIO
try:
    import mediapipe as mp
    MEDIAPIPE_AVAILABLE = True
except ImportError:
    MEDIAPIPE_AVAILABLE = False

class FaceDetector:
    """Face detection using MediaPipe (primary) and Haar Cascade (fallback)"""
    
    def __init__(self):
        """Initialize face detector with MediaPipe and Haar Cascade fallback"""
        # Initialize MediaPipe Face Detection if available
        if MEDIAPIPE_AVAILABLE:
            self.mp_face_detection = mp.solutionsface_detection
            self.face_detection = self.mp_face_detection.FaceDetection(
                model_selection=1,  # 1 = full range detection, 0 = short range
                min_detection_confidence=0.5
            )
        else:
            self.mp_face_detection = None
            self.face_detection = None
        
        # Load Haar Cascade as fallback
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        self.face_cascade = cv2.CascadeClassifier(cascade_path)
        
        if self.face_cascade.empty():
            raise RuntimeError("Failed to load Haar Cascade classifier")
        
        # Haar Cascade parameters (adjusted for better detection)
        self.scale_factor = 1.05  # More sensitive (was 1.1)
        self.min_neighbors = 4    # Lower threshold (was 5)
        self.min_size = (20, 20)  # Smaller minimum (was 30, 30)
    
    def _detect_faces_mediapipe(self, frame):
        """
        Detect faces using MediaPipe
        Returns: (num_faces, face_coordinates, avg_confidence)
        """
        if not self.face_detection:
            return 0, [], 0.0
        
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_detection.process(rgb_frame)
        
        num_faces = 0
        face_coordinates = []
        confidences = []
        
        if results.detections:
            h, w = frame.shape[:2]
            for detection in results.detections:
                num_faces += 1
                bb = detection.location_data.relative_bounding_box
                x = int(bb.xmin * w)
                y = int(bb.ymin * h)
                width = int(bb.width * w)
                height = int(bb.height * h)
                face_coordinates.append((x, y, width, height))
                confidences.append(detection.score[0] if detection.score else 0.5)
        
        avg_confidence = np.mean(confidences) if confidences else 0.0
        return num_faces, face_coordinates, float(avg_confidence)
    
    def _detect_faces_haar(self, frame):
        """
        Detect faces using Haar Cascade (fallback)
        Returns: (num_faces, face_coordinates, avg_confidence)
        """
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = self.face_cascade.detectMultiScale(
            gray,
            scaleFactor=self.scale_factor,
            minNeighbors=self.min_neighbors,
            minSize=self.min_size
        )
        
        num_faces = len(faces)
        face_coordinates = [(int(x), int(y), int(w), int(h)) for x, y, w, h in faces]
        
        # Calculate confidence based on face size
        confidence = 0.0
        if num_faces > 0:
            x, y, w, h = faces[0]
            face_area = (w * h) / (frame.shape[0] * frame.shape[1])
            confidence = min(1.0, face_area * 1.5)
        
        return num_faces, face_coordinates, float(confidence)
    
    def detect_suspicious_activity(self, frame):
        """
        Detect suspicious activity like phone/device on screen
        Uses edge detection and contour analysis
        
        Returns: bool (True if suspicious activity detected)
        """
        try:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            
            # Apply morphological operations to detect rectangular objects
            edges = cv2.Canny(gray, 50, 150)
            kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
            edges = cv2.dilate(edges, kernel, iterations=2)
            edges = cv2.erode(edges, kernel, iterations=1)
            
            # Find contours
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            h, w = frame.shape[:2]
            frame_area = h * w
            
            # Check for suspicious rectangular objects (phones are typically rectangular)
            for contour in contours:
                area = cv2.contourArea(contour)
                
                # Filter by area: not too small, not covering entire frame
                if area < 500 or area > frame_area * 0.4:
                    continue
                
                # Check if object is roughly rectangular
                peri = cv2.arcLength(contour, True)
                approx = cv2.approxPolyDP(contour, 0.02 * peri, True)
                
                # Rectangle should have 4 corners
                if len(approx) == 4:
                    # Check aspect ratio (phones are typically portrait or landscape)
                    x, y, obj_w, obj_h = cv2.boundingRect(approx)
                    aspect_ratio = float(obj_w) / obj_h if obj_h > 0 else 1
                    
                    # Phone screens are typically 1:2 to 2:1 ratio
                    if 0.4 < aspect_ratio < 2.5:
                        # Check if object is in frame (not just border artifacts)
                        if x > w * 0.1 and y > h * 0.1 and (x + obj_w) < w * 0.9:
                            return True
            
            return False
        except:
            return False
    
    def detect_faces_from_base64(self, image_data):
        """
        Detect faces from base64 encoded image
        
        Returns:
            dict: {
                'faces_detected': int,
                'status': str ('normal', 'no_face', 'multiple_faces', 'suspicious_activity'),
                'confidence': float,
                'face_coordinates': list of (x, y, w, h),
                'error': str (if any)
            }
        """
        try:
            # Remove data URI prefix if present
            if ',' in image_data:
                image_data = image_data.split(',')[1]
            
            # Decode base64 image
            image_bytes = base64.b64decode(image_data)
            nparr = np.frombuffer(image_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if frame is None:
                return {
                    'faces_detected': 0,
                    'status': 'no_face',
                    'confidence': 0.0,
                    'face_coordinates': [],
                    'error': 'Failed to decode image'
                }
            
            # Try MediaPipe first, fall back to Haar Cascade
            if MEDIAPIPE_AVAILABLE and self.face_detection:
                num_faces, face_coordinates, confidence = self._detect_faces_mediapipe(frame)
            else:
                num_faces, face_coordinates, confidence = self._detect_faces_haar(frame)
            
            # Determine status based on face count
            if num_faces == 0:
                # Check for suspicious activity when no face detected
                if self.detect_suspicious_activity(frame):
                    status = 'suspicious_activity'
                else:
                    status = 'no_face'
                confidence = 0.0
            elif num_faces == 1:
                # Check for suspicious activity even with face present
                if self.detect_suspicious_activity(frame):
                    status = 'suspicious_activity'
                else:
                    status = 'normal'
            else:
                status = 'multiple_faces'
                confidence = 0.5
            
            return {
                'faces_detected': num_faces,
                'status': status,
                'confidence': round(float(confidence), 2),
                'face_coordinates': face_coordinates,
                'error': None
            }
        
        except Exception as e:
            return {
                'faces_detected': 0,
                'status': 'no_face',
                'confidence': 0.0,
                'face_coordinates': [],
                'error': str(e)
            }
    
    def detect_faces_from_cv2_image(self, frame):
        """
        Detect faces from OpenCV image
        
        Args:
            frame: OpenCV image (numpy array)
        
        Returns:
            dict: Detection results (same as detect_faces_from_base64)
        """
        try:
            if frame is None or frame.size == 0:
                return {
                    'faces_detected': 0,
                    'status': 'no_face',
                    'confidence': 0.0,
                    'face_coordinates': [],
                    'error': 'Invalid image'
                }
            
            # Try MediaPipe first, fall back to Haar Cascade
            if MEDIAPIPE_AVAILABLE and self.face_detection:
                num_faces, face_coordinates, confidence = self._detect_faces_mediapipe(frame)
            else:
                num_faces, face_coordinates, confidence = self._detect_faces_haar(frame)
            
            # Determine status
            if num_faces == 0:
                if self.detect_suspicious_activity(frame):
                    status = 'suspicious_activity'
                else:
                    status = 'no_face'
                confidence = 0.0
            elif num_faces == 1:
                if self.detect_suspicious_activity(frame):
                    status = 'suspicious_activity'
                else:
                    status = 'normal'
            else:
                status = 'multiple_faces'
                confidence = 0.5
            
            return {
                'faces_detected': num_faces,
                'status': status,
                'confidence': round(float(confidence), 2),
                'face_coordinates': face_coordinates,
                'error': None
            }
        
        except Exception as e:
            return {
                'faces_detected': 0,
                'status': 'no_face',
                'confidence': 0.0,
                'face_coordinates': [],
                'error': str(e)
            }
    
    def annotate_frame(self, frame, faces):
        """
        Draw rectangles around detected faces
        
        Args:
            frame: OpenCV image
            faces: List of face coordinates
        
        Returns:
            frame with annotations
        """
        frame_copy = frame.copy()
        for (x, y, w, h) in faces:
            cv2.rectangle(frame_copy, (x, y), (x+w, y+h), (0, 255, 0), 2)
            cv2.putText(frame_copy, 'Face', (x, y-10), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
        
        return frame_copy


# Create a global instance
face_detector = FaceDetector()
