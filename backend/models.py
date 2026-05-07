from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import hashlib

db = SQLAlchemy()

class User(db.Model):
    """User model for students and teachers"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='student')  # 'student' or 'teacher'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    exams_taken = db.relationship('Result', backref='student', lazy=True)
    logs = db.relationship('ProctorLog', backref='user', lazy=True)
    questions_created = db.relationship('Question', backref='creator', lazy=True)
    
    def set_password(self, password):
        """Hash and set password"""
        self.password = hashlib.sha256(password.encode()).hexdigest()
    
    def verify_password(self, password):
        """Verify password against stored hash"""
        return self.password == hashlib.sha256(password.encode()).hexdigest()
    
    def to_dict(self):
        """Convert to dictionary"""
        return {
            'id': self.id,
            'email': self.email,
            'full_name': self.full_name,
            'role': self.role
        }


class Question(db.Model):
    """Question model for exam questions"""
    __tablename__ = 'questions'
    
    id = db.Column(db.Integer, primary_key=True)
    question_text = db.Column(db.Text, nullable=False)
    option_a = db.Column(db.String(255), nullable=False)
    option_b = db.Column(db.String(255), nullable=False)
    option_c = db.Column(db.String(255), nullable=False)
    option_d = db.Column(db.String(255), nullable=False)
    correct_answer = db.Column(db.String(1), nullable=False)  # A, B, C, D
    subject = db.Column(db.String(100), default='General')
    difficulty = db.Column(db.String(20), default='Medium')  # Easy, Medium, Hard
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        """Convert to dictionary (without correct answer)"""
        return {
            'id': self.id,
            'question_text': self.question_text,
            'option_a': self.option_a,
            'option_b': self.option_b,
            'option_c': self.option_c,
            'option_d': self.option_d,
            'subject': self.subject,
            'difficulty': self.difficulty
        }
    
    def to_dict_with_answer(self):
        """Convert to dictionary with correct answer (for grading)"""
        data = self.to_dict()
        data['correct_answer'] = self.correct_answer
        return data


class Exam(db.Model):
    """Exam model"""
    __tablename__ = 'exams'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    duration_minutes = db.Column(db.Integer, default=30)  # Duration in minutes
    total_questions = db.Column(db.Integer, default=10)
    passing_percentage = db.Column(db.Float, default=50.0)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    results = db.relationship('Result', backref='exam', lazy=True)
    exam_questions = db.relationship('ExamQuestion', backref='exam', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'duration_minutes': self.duration_minutes,
            'total_questions': self.total_questions,
            'passing_percentage': self.passing_percentage
        }


class ExamQuestion(db.Model):
    """Mapping of questions to exams"""
    __tablename__ = 'exam_questions'
    
    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    sequence = db.Column(db.Integer)  # Order of question in exam
    
    question = db.relationship('Question', backref='exam_mappings')


class Result(db.Model):
    """Result model - stores exam results"""
    __tablename__ = 'results'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=False)
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    submitted_at = db.Column(db.DateTime)
    total_questions = db.Column(db.Integer)
    correct_answers = db.Column(db.Integer, default=0)
    score = db.Column(db.Float, default=0.0)
    violations_count = db.Column(db.Integer, default=0)
    status = db.Column(db.String(50), default='Normal')  # Normal, Suspicious, Cheating
    face_validated = db.Column(db.Boolean, default=False)  # Face validation before exam
    initial_face_image = db.Column(db.LargeBinary)  # Store initial face image for comparison
    face_validation_confidence = db.Column(db.Float, default=0.0)  # Confidence of initial face detection
    
    # Relationships
    answers = db.relationship('StudentAnswer', backref='result', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'exam_id': self.exam_id,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'submitted_at': self.submitted_at.isoformat() if self.submitted_at else None,
            'total_questions': self.total_questions,
            'correct_answers': self.correct_answers,
            'score': self.score,
            'violations_count': self.violations_count,
            'status': self.status
        }


class StudentAnswer(db.Model):
    """Student answer model"""
    __tablename__ = 'student_answers'
    
    id = db.Column(db.Integer, primary_key=True)
    result_id = db.Column(db.Integer, db.ForeignKey('results.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    selected_answer = db.Column(db.String(1))  # A, B, C, D or None
    is_correct = db.Column(db.Boolean, default=False)
    time_spent = db.Column(db.Integer)  # seconds
    
    question = db.relationship('Question')


class ProctorLog(db.Model):
    """Proctoring log model - tracks suspicious activities"""
    __tablename__ = 'proctor_logs'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=True)
    result_id = db.Column(db.Integer, db.ForeignKey('results.id'), nullable=True)
    event_type = db.Column(db.String(50), nullable=False)  # 'no_face', 'multiple_faces', 'normal'
    face_count = db.Column(db.Integer, default=0)
    confidence = db.Column(db.Float)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    details = db.Column(db.Text)  # Additional details
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'event_type': self.event_type,
            'face_count': self.face_count,
            'confidence': self.confidence,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'details': self.details
        }


# Many-to-Many relationship for exam results and questions
__all__ = ['db', 'User', 'Question', 'Exam', 'ExamQuestion', 'Result', 'StudentAnswer', 'ProctorLog']
