from flask import Blueprint, request, jsonify, session
from models import db, User, Question, Exam, ExamQuestion, Result
from functools import wraps

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')


def teacher_required(f):
    """Decorator to check if user is a teacher"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({'error': 'Not authenticated'}), 401
        if session.get('role') != 'teacher':
            return jsonify({'error': 'Teacher access required'}), 403
        return f(*args, **kwargs)
    return decorated_function


@admin_bp.route('/add-question', methods=['POST'])
@teacher_required
def add_question():
    """Add a new question"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Validate correct answer
        if data['correct_answer'] not in ['A', 'B', 'C', 'D', 'a', 'b', 'c', 'd']:
            return jsonify({'error': 'Invalid correct answer'}), 400
        
        # Create question
        question = Question(
            question_text=data['question_text'],
            option_a=data['option_a'],
            option_b=data['option_b'],
            option_c=data['option_c'],
            option_d=data['option_d'],
            correct_answer=data['correct_answer'].upper(),
            subject=data.get('subject', 'General'),
            difficulty=data.get('difficulty', 'Medium'),
            created_by=session.get('user_id')
        )
        
        db.session.add(question)
        db.session.commit()
        
        return jsonify({
            'message': 'Question added successfully',
            'question': question.to_dict_with_answer()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/questions', methods=['GET'])
@teacher_required
def get_questions():
    """Get all questions created by teacher"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        
        questions = Question.query.filter_by(created_by=session.get('user_id'))\
            .paginate(page=page, per_page=per_page)
        
        return jsonify({
            'questions': [q.to_dict_with_answer() for q in questions.items],
            'total': questions.total,
            'pages': questions.pages,
            'current_page': page
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/create-exam', methods=['POST'])
@teacher_required
def create_exam():
    """Create a new exam"""
    try:
        data = request.get_json()
        
        if not data or not data.get('title'):
            return jsonify({'error': 'Exam title required'}), 400
        
        if 'question_ids' not in data or not data['question_ids']:
            return jsonify({'error': 'At least one question required'}), 400
        
        # Create exam
        exam = Exam(
            title=data['title'],
            description=data.get('description', ''),
            duration_minutes=data.get('duration_minutes', 30),
            total_questions=len(data['question_ids']),
            passing_percentage=data.get('passing_percentage', 50.0),
            created_by=session.get('user_id')
        )
        
        db.session.add(exam)
        db.session.flush()  # Flush to get exam ID
        
        # Add questions to exam
        for idx, question_id in enumerate(data['question_ids']):
            question = Question.query.get(question_id)
            if question:
                exam_question = ExamQuestion(
                    exam_id=exam.id,
                    question_id=question_id,
                    sequence=idx + 1
                )
                db.session.add(exam_question)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Exam created successfully',
            'exam': exam.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/exams', methods=['GET'])
@teacher_required
def get_exams():
    """Get all exams created by teacher"""
    try:
        exams = Exam.query.filter_by(created_by=session.get('user_id')).all()
        
        return jsonify({
            'exams': [e.to_dict() for e in exams]
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/student-results', methods=['GET'])
@teacher_required
def get_student_results():
    """Get results of all students for teacher's exams"""
    try:
        # Get all exams created by this teacher
        exams = Exam.query.filter_by(created_by=session.get('user_id')).all()
        exam_ids = [e.id for e in exams]
        
        # Get all results for these exams
        results = Result.query.filter(Result.exam_id.in_(exam_ids))\
            .order_by(Result.submitted_at.desc()).all()
        
        result_data = []
        for result in results:
            student = User.query.get(result.user_id)
            exam = Exam.query.get(result.exam_id)
            
            result_data.append({
                'result_id': result.id,
                'student_name': student.full_name if student else 'Unknown',
                'student_email': student.email if student else 'Unknown',
                'exam_title': exam.title if exam else 'Unknown',
                'score': result.score,
                'violations': result.violations_count,
                'status': result.status,
                'submitted_at': result.submitted_at.isoformat() if result.submitted_at else None
            })
        
        return jsonify({
            'results': result_data,
            'total': len(result_data)
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/student-result/<int:result_id>', methods=['GET'])
@teacher_required
def get_student_result_detail(result_id):
    """Get detailed result for a student"""
    try:
        result = Result.query.get(result_id)
        if not result:
            return jsonify({'error': 'Result not found'}), 404
        
        # Check if teacher owns the exam
        exam = Exam.query.get(result.exam_id)
        if exam.created_by != session.get('user_id'):
            return jsonify({'error': 'Unauthorized'}), 403
        
        student = User.query.get(result.user_id)
        
        return jsonify({
            'student': {
                'name': student.full_name,
                'email': student.email
            },
            'exam': exam.to_dict(),
            'result': result.to_dict()
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/dashboard', methods=['GET'])
@teacher_required
def get_admin_dashboard():
    """Get admin dashboard statistics"""
    try:
        user_id = session.get('user_id')
        
        # Get exams created by teacher
        exams = Exam.query.filter_by(created_by=user_id).all()
        questions = Question.query.filter_by(created_by=user_id).all()
        
        # Get results for teacher's exams
        exam_ids = [e.id for e in exams]
        results = Result.query.filter(Result.exam_id.in_(exam_ids)).all() if exam_ids else []
        
        # Calculate statistics
        total_exams = len(exams)
        total_questions = len(questions)
        total_students = len(set(r.user_id for r in results))
        total_results = len(results)
        
        cheating_count = sum(1 for r in results if r.status == 'Cheating')
        suspicious_count = sum(1 for r in results if r.status == 'Suspicious')
        normal_count = sum(1 for r in results if r.status == 'Normal')
        
        return jsonify({
            'statistics': {
                'total_exams': total_exams,
                'total_questions': total_questions,
                'total_students': total_students,
                'total_results': total_results,
                'cheating_flagged': cheating_count,
                'suspicious_activity': suspicious_count,
                'normal_results': normal_count
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
