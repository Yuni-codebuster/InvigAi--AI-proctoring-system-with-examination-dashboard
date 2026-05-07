from flask import Blueprint, request, jsonify, session
from models import db, ProctorLog, Result, Exam
from utils.face_detection import face_detector
from datetime import datetime
from functools import wraps
import base64
import io

proctoring_bp = Blueprint('proctoring', __name__, url_prefix='/api/proctoring')


def login_required(f):
    """Decorator to check if user is logged in"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Not authenticated'}), 401
        return f(*args, **kwargs)
    return decorated_function


@proctoring_bp.route('/detect', methods=['POST'])
@login_required
def detect_face():
    """
    Detect face from base64 image
    Endpoint receives image from React and returns detection status
    """
    try:
        data = request.get_json()
        
        if not data or 'image' not in data:
            return jsonify({'error': 'Image data required'}), 400
        
        image_data = data.get('image')
        result_id = data.get('result_id')
        
        # Perform face detection
        detection_result = face_detector.detect_faces_from_base64(image_data)
        
        # Log the detection event if result_id is provided
        if result_id:
            try:
                result = Result.query.get(result_id)
                if result and result.user_id == session.get('user_id'):
                    log_entry = ProctorLog(
                        user_id=session.get('user_id'),
                        result_id=result_id,
                        exam_id=result.exam_id,
                        event_type=detection_result['status'],
                        face_count=detection_result['faces_detected'],
                        confidence=detection_result['confidence'],
                        timestamp=datetime.utcnow(),
                        details=f"Faces detected: {detection_result['faces_detected']}"
                    )
                    db.session.add(log_entry)
                    db.session.commit()
            except Exception as log_error:
                print(f"Error logging detection: {log_error}")
                db.session.rollback()
        
        return jsonify({
            'status': detection_result['status'],
            'faces_detected': detection_result['faces_detected'],
            'confidence': detection_result['confidence'],
            'face_coordinates': detection_result['face_coordinates'],
            'timestamp': datetime.utcnow().isoformat(),
            'error': detection_result['error']
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@proctoring_bp.route('/validate-face', methods=['POST'])
@login_required
def validate_face():
    """
    Validate candidate face before exam starts
    Requires exactly one face to be detected with sufficient confidence
    """
    try:
        data = request.get_json()
        
        if not data or 'image' not in data:
            return jsonify({'error': 'Image data required'}), 400
        
        result_id = data.get('result_id')
        image_data = data.get('image')  # base64 encoded image
        
        if not result_id:
            return jsonify({'error': 'Result ID required'}), 400
        
        # Verify user owns this result
        user_id = session.get('user_id')
        result = Result.query.get(result_id)
        
        if not result or result.user_id != user_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        if result.face_validated:
            return jsonify({'error': 'Face already validated'}), 400
        
        # Perform face detection
        detection_result = face_detector.detect_faces_from_base64(image_data)
        
        # Check if exactly one face is detected
        if detection_result['faces_detected'] != 1:
            return jsonify({
                'success': False,
                'error': f"Please ensure exactly one face is visible. Found {detection_result['faces_detected']} face(s).",
                'faces_detected': detection_result['faces_detected'],
                'required': 1
            }), 400
        
        # Check confidence level (minimum 70%)
        confidence = detection_result['confidence']
        if confidence < 0.3:
            return jsonify({
                'success': False,
                'error': f"Face detection confidence too low ({confidence:.0%}). Ensure good lighting and clear face visibility.",
                'confidence': confidence,
                'min_required': 0.3
            }), 400
        
        # Convert image to binary for storage
        try:
            # Remove data URL prefix if present
            if ',' in image_data:
                image_data = image_data.split(',')[1]
            
            image_binary = base64.b64decode(image_data)
            
            # Store face image and validation info
            result.initial_face_image = image_binary
            result.face_validated = True
            result.face_validation_confidence = confidence
            db.session.commit()
            
            return jsonify({
                'success': True,
                'message': 'Face validation successful',
                'confidence': confidence,
                'result_id': result_id
            }), 200
            
        except Exception as e:
            db.session.rollback()
            return jsonify({'error': f'Failed to save face image: {str(e)}'}), 500
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
@login_required
def get_logs(result_id):
    """Get proctoring logs for a result with violation analysis"""
    try:
        user_id = session.get('user_id')
        role = session.get('role', 'student')
        
        # Check authorization
        result = Result.query.get(result_id)
        if not result:
            return jsonify({'error': 'Result not found'}), 404
        
        if result.user_id != user_id and role != 'teacher':
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Get logs
        logs = ProctorLog.query.filter_by(result_id=result_id)\
            .order_by(ProctorLog.timestamp).all()
        
        # Count violation types
        total_checks = len(logs)
        no_face_count = sum(1 for log in logs if log.event_type == 'no_face')
        multiple_faces_count = sum(1 for log in logs if log.event_type == 'multiple_faces')
        suspicious_activity_count = sum(1 for log in logs if log.event_type == 'suspicious_activity')
        violation_count = total_checks - sum(1 for log in logs if log.event_type == 'normal')
        
        # Calculate percentages
        no_face_percentage = (no_face_count / total_checks * 100) if total_checks > 0 else 0
        multiple_faces_percentage = (multiple_faces_count / total_checks * 100) if total_checks > 0 else 0
        suspicious_activity_percentage = (suspicious_activity_count / total_checks * 100) if total_checks > 0 else 0
        
        return jsonify({
            'total_logs': len(logs),
            'total_checks': total_checks,
            'violations': violation_count,
            'violation_types': {
                'no_face': no_face_count,
                'multiple_faces': multiple_faces_count,
                'suspicious_activity': suspicious_activity_count
            },
            'violation_percentages': {
                'no_face': round(no_face_percentage, 2),
                'multiple_faces': round(multiple_faces_percentage, 2),
                'suspicious_activity': round(suspicious_activity_percentage, 2)
            },
            'logs': [log.to_dict() for log in logs]
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@proctoring_bp.route('/summary/<int:result_id>', methods=['GET'])
@login_required
def get_proctoring_summary(result_id):
    """Get summary of proctoring for a result with cheating detection"""
    try:
        user_id = session.get('user_id')
        
        result = Result.query.get(result_id)
        if not result:
            return jsonify({'error': 'Result not found'}), 404
        
        if result.user_id != user_id and session.get('role') != 'teacher':
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Get logs
        logs = ProctorLog.query.filter_by(result_id=result_id).all()
        
        # Calculate statistics
        total_checks = len(logs)
        violations = [log for log in logs if log.event_type != 'normal']
        
        # Count violation types
        no_face_count = sum(1 for log in logs if log.event_type == 'no_face')
        multiple_faces_count = sum(1 for log in logs if log.event_type == 'multiple_faces')
        suspicious_activity_count = sum(1 for log in logs if log.event_type == 'suspicious_activity')
        
        # Calculate percentages
        no_face_percentage = (no_face_count / total_checks * 100) if total_checks > 0 else 0
        multiple_faces_percentage = (multiple_faces_count / total_checks * 100) if total_checks > 0 else 0
        suspicious_activity_percentage = (suspicious_activity_count / total_checks * 100) if total_checks > 0 else 0
        
        # Determine cheating status based on thresholds
        is_cheating = False
        cheating_indicators = []
        
        if no_face_percentage > 35:
            is_cheating = True
            cheating_indicators.append(f"No face detected {no_face_percentage:.1f}% of time (threshold: 35%)")
        
        if multiple_faces_percentage > 20:
            is_cheating = True
            cheating_indicators.append(f"Multiple faces detected {multiple_faces_percentage:.1f}% of time (threshold: 20%)")
        
        if suspicious_activity_percentage > 50:
            is_cheating = True
            cheating_indicators.append(f"Suspicious activity {suspicious_activity_percentage:.1f}% of time (threshold: 50%)")
        
        summary = {
            'total_checks': total_checks,
            'violations': len(violations),
            'violation_types': {
                'no_face': no_face_count,
                'multiple_faces': multiple_faces_count,
                'suspicious_activity': suspicious_activity_count,
                'normal': total_checks - len(violations)
            },
            'violation_percentages': {
                'no_face': round(no_face_percentage, 2),
                'multiple_faces': round(multiple_faces_percentage, 2),
                'suspicious_activity': round(suspicious_activity_percentage, 2)
            },
            'cheating_detected': is_cheating,
            'cheating_indicators': cheating_indicators,
            'timeline': []
        }
        
        # Create timeline
        for log in sorted(logs, key=lambda x: x.timestamp):
            summary['timeline'].append({
                'time': log.timestamp.isoformat(),
                'event': log.event_type,
                'details': log.details
            })
        
        return jsonify(summary), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
