from flask import Blueprint, request, jsonify, session
from models import db, Question, Exam, ExamQuestion, Result, StudentAnswer, ProctorLog
from datetime import datetime, timedelta
from functools import wraps

exam_bp = Blueprint('exam', __name__, url_prefix='/api/exam')


def login_required(f):
    """Decorator to check if user is logged in"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Not authenticated'}), 401
        return f(*args, **kwargs)
    return decorated_function


@exam_bp.route('/all-questions', methods=['GET'])
@login_required
def get_all_questions():
    """Get all available questions"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        
        questions = Question.query.paginate(page=page, per_page=per_page)
        
        return jsonify({
            'questions': [q.to_dict() for q in questions.items],
            'total': questions.total,
            'pages': questions.pages,
            'current_page': page
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@exam_bp.route('/start', methods=['POST'])
@login_required
def start_exam():
    """Start an exam - requires face validation first"""
    try:
        data = request.get_json()
        exam_id = data.get('exam_id') if data else None
        result_id = data.get('result_id') if data else None  # For resuming
        
        if not exam_id:
            return jsonify({'error': 'Exam ID required'}), 400
        
        # Get exam
        exam = Exam.query.get(exam_id)
        if not exam:
            return jsonify({'error': 'Exam not found'}), 404
        
        user_id = session.get('user_id')
        
        # If result_id provided, check if face is already validated
        if result_id:
            result = Result.query.get(result_id)
            if not result or result.user_id != user_id or result.exam_id != exam_id:
                return jsonify({'error': 'Invalid result'}), 400
            
            if not result.face_validated:
                return jsonify({
                    'error': 'Face validation required',
                    'face_validation_required': True,
                    'result_id': result_id
                }), 403
        else:
            # Create new result record
            result = Result(
                user_id=user_id,
                exam_id=exam_id,
                total_questions=exam.total_questions,
                started_at=datetime.utcnow()
            )
            
            db.session.add(result)
            db.session.commit()
            
            # Face validation is required before exam can start
            return jsonify({
                'error': 'Face validation required',
                'face_validation_required': True,
                'result_id': result.id
            }), 403
        
        # Face is validated, get exam questions
        exam_questions = ExamQuestion.query.filter_by(exam_id=exam_id)\
            .order_by(ExamQuestion.sequence).all()
        
        questions = []
        for eq in exam_questions:
            q = eq.question.to_dict()
            # Don't send correct answer to student
            questions.append(q)
        
        return jsonify({
            'exam': exam.to_dict(),
            'questions': questions,
            'result_id': result.id,
            'start_time': result.started_at.isoformat(),
            'duration_minutes': exam.duration_minutes
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@exam_bp.route('/submit', methods=['POST'])
@login_required
def submit_exam():
    """Submit exam - calculate score and status"""
    try:
        data = request.get_json()
        result_id = data.get('result_id')
        answers = data.get('answers', {})  # {question_id: 'selected_answer'}
        
        if not result_id:
            return jsonify({'error': 'Result ID required'}), 400
        
        user_id = session.get('user_id')
        result = Result.query.get(result_id)
        
        if not result:
            return jsonify({'error': 'Result not found'}), 404
        
        if result.user_id != user_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        if result.submitted_at:
            return jsonify({'error': 'Exam already submitted'}), 400
        
        # Store student answers and calculate score
        correct_count = 0
        for question_id, selected_answer in answers.items():
            question = Question.query.get(int(question_id))
            if not question:
                continue
            
            is_correct = selected_answer == question.correct_answer
            if is_correct:
                correct_count += 1
            
            # Store answer
            student_answer = StudentAnswer(
                result_id=result_id,
                question_id=int(question_id),
                selected_answer=selected_answer,
                is_correct=is_correct
            )
            db.session.add(student_answer)
        
        # Calculate score as percentage
        if result.total_questions > 0:
            score = (correct_count / result.total_questions) * 100
        else:
            score = 0.0
        
        # Get violation logs for cheating detection
        logs = ProctorLog.query.filter_by(result_id=result_id).all()
        total_checks = len(logs)
        
        # Count violation types
        no_face_count = sum(1 for log in logs if log.event_type == 'no_face')
        multiple_faces_count = sum(1 for log in logs if log.event_type == 'multiple_faces')
        suspicious_activity_count = sum(1 for log in logs if log.event_type == 'suspicious_activity')
        
        # Calculate percentages
        no_face_percentage = (no_face_count / total_checks * 100) if total_checks > 0 else 0
        multiple_faces_percentage = (multiple_faces_count / total_checks * 100) if total_checks > 0 else 0
        suspicious_activity_percentage = (suspicious_activity_count / total_checks * 100) if total_checks > 0 else 0
        
        # Determine status based on cheating thresholds
        is_cheating = False
        if no_face_percentage > 35 or multiple_faces_percentage > 20 or suspicious_activity_percentage > 50:
            is_cheating = True
        
        # Set status
        if is_cheating:
            status = 'Cheating'
        else:
            total_violations = len([log for log in logs if log.event_type != 'normal'])
            if total_violations == 0:
                status = 'Normal'
            else:
                status = 'Suspicious'
        
        violations = len([log for log in logs if log.event_type != 'normal'])
        
        # Update result
        result.submitted_at = datetime.utcnow()
        result.correct_answers = correct_count
        result.score = score
        result.violations_count = violations
        result.status = status
        
        db.session.commit()
        
        return jsonify({
            'result': result.to_dict(),
            'exam_status': status,
            'performance': {
                'correct_answers': correct_count,
                'total_questions': result.total_questions,
                'score_percentage': round(score, 2),
                'violations': violations
            }
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@exam_bp.route('/result/<int:result_id>', methods=['GET'])
@login_required
def get_result(result_id):
    """Get exam result"""
    try:
        user_id = session.get('user_id')
        result = Result.query.get(result_id)
        
        if not result:
            return jsonify({'error': 'Result not found'}), 404
        
        if result.user_id != user_id and session.get('role') != 'teacher':
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Get violation logs
        logs = ProctorLog.query.filter_by(result_id=result_id).all()
        
        # Get student answers
        student_answers = StudentAnswer.query.filter_by(result_id=result_id).all()
        
        return jsonify({
            'result': result.to_dict(),
            'logs': [log.to_dict() for log in logs],
            'answers': [
                {
                    'question_id': sa.question_id,
                    'selected_answer': sa.selected_answer,
                    'is_correct': sa.is_correct
                }
                for sa in student_answers
            ]
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@exam_bp.route('/my-results', methods=['GET'])
@login_required
def get_my_results():
    """Get current user's exam results"""
    try:
        user_id = session.get('user_id')
        
        results = Result.query.filter_by(user_id=user_id)\
            .order_by(Result.submitted_at.desc()).all()
        
        return jsonify({
            'results': [r.to_dict() for r in results]
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@exam_bp.route('/available', methods=['GET'])
@login_required
def get_available_exams():
    """Return BCA sample papers for students."""
    try:
        exams = Exam.query.order_by(Exam.created_at.desc()).all()
        available_exams = []

        for exam in exams:
            title = (exam.title or '').lower()
            description = (exam.description or '').lower()
            if 'bca' not in title and 'bca' not in description:
                continue

            exam_questions = ExamQuestion.query.filter_by(exam_id=exam.id).all()
            subjects = sorted({mapping.question.subject for mapping in exam_questions if mapping.question})

            available_exams.append({
                **exam.to_dict(),
                'questions_count': len(exam_questions),
                'subjects': subjects
            })

        return jsonify({
            'exams': available_exams,
            'total': len(available_exams)
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500
