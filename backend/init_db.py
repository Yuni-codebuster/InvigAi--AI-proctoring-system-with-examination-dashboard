"""
Database initialization script
Creates tables and adds sample data
"""

from app import app, db
from models import User, Question, Exam, ExamQuestion
from data.bca_sample_papers import BCA_SAMPLE_PAPERS, BCA_MOCK_TESTS


def get_or_create_sample_teacher():
    """Get or create the sample teacher account."""
    teacher = User.query.filter_by(email='teacher@example.com').first()
    if teacher:
        return teacher

    teacher = User(
        email='teacher@example.com',
        full_name='Dr. John Smith',
        role='teacher'
    )
    teacher.set_password('teacher123')
    db.session.add(teacher)
    db.session.flush()
    return teacher


def get_or_create_sample_student():
    """Get or create the sample student account."""
    student = User.query.filter_by(email='student@example.com').first()
    if student:
        return student

    student = User(
        email='student@example.com',
        full_name='Alice Johnson',
        role='student'
    )
    student.set_password('student123')
    db.session.add(student)
    db.session.flush()
    return student


def seed_exam_collection(teacher, papers, label):
    """Insert a collection of BCA papers only if they do not already exist."""
    created_papers = 0
    created_questions = 0

    for paper_data in papers:
        existing_exam = Exam.query.filter_by(title=paper_data['title']).first()
        if existing_exam:
            continue

        paper_questions = []
        for question_data in paper_data['questions']:
            question = Question(
                question_text=question_data['question_text'],
                option_a=question_data['option_a'],
                option_b=question_data['option_b'],
                option_c=question_data['option_c'],
                option_d=question_data['option_d'],
                correct_answer=question_data['correct_answer'],
                subject=question_data['subject'],
                difficulty=question_data['difficulty'],
                created_by=teacher.id
            )
            db.session.add(question)
            paper_questions.append(question)
            created_questions += 1

        db.session.flush()

        exam = Exam(
            title=paper_data['title'],
            description=paper_data['description'],
            duration_minutes=paper_data['duration_minutes'],
            total_questions=len(paper_questions),
            passing_percentage=paper_data['passing_percentage'],
            created_by=teacher.id
        )
        db.session.add(exam)
        db.session.flush()

        for idx, question in enumerate(paper_questions):
            db.session.add(ExamQuestion(
                exam_id=exam.id,
                question_id=question.id,
                sequence=idx + 1
            ))

        created_papers += 1

    if created_papers or created_questions:
        db.session.commit()
        print(f"✓ Created {created_papers} {label} with {created_questions} questions")

def init_database():
    """Initialize database with tables and sample data"""
    with app.app_context():
        # Create all tables
        db.create_all()
        print("✓ Database tables created")

        teacher = get_or_create_sample_teacher()
        get_or_create_sample_student()

        if not Question.query.first():
            # Create starter general knowledge questions if the database is empty.
            questions = [
                Question(
                    question_text="What is the capital of France?",
                    option_a="London",
                    option_b="Paris",
                    option_c="Berlin",
                    option_d="Madrid",
                    correct_answer="B",
                    subject="Geography",
                    difficulty="Easy",
                    created_by=teacher.id
                ),
                Question(
                    question_text="Which planet is closest to the Sun?",
                    option_a="Venus",
                    option_b="Mercury",
                    option_c="Earth",
                    option_d="Mars",
                    correct_answer="B",
                    subject="Science",
                    difficulty="Easy",
                    created_by=teacher.id
                ),
                Question(
                    question_text="What is the largest ocean on Earth?",
                    option_a="Atlantic Ocean",
                    option_b="Indian Ocean",
                    option_c="Arctic Ocean",
                    option_d="Pacific Ocean",
                    correct_answer="D",
                    subject="Geography",
                    difficulty="Medium",
                    created_by=teacher.id
                ),
                Question(
                    question_text="Who wrote 'Romeo and Juliet'?",
                    option_a="Jane Austen",
                    option_b="William Shakespeare",
                    option_c="Mark Twain",
                    option_d="Charles Dickens",
                    correct_answer="B",
                    subject="Literature",
                    difficulty="Medium",
                    created_by=teacher.id
                ),
                Question(
                    question_text="What is the chemical symbol for Gold?",
                    option_a="Go",
                    option_b="Gd",
                    option_c="Au",
                    option_d="Ag",
                    correct_answer="C",
                    subject="Chemistry",
                    difficulty="Medium",
                    created_by=teacher.id
                ),
            ]

            for q in questions:
                db.session.add(q)

            db.session.flush()

            exam = Exam(
                title="General Knowledge Test",
                description="A basic test covering geography, science, and literature",
                duration_minutes=10,
                total_questions=len(questions),
                passing_percentage=50.0,
                created_by=teacher.id
            )
            db.session.add(exam)
            db.session.flush()

            for idx, question in enumerate(questions):
                db.session.add(ExamQuestion(
                    exam_id=exam.id,
                    question_id=question.id,
                    sequence=idx + 1
                ))

            db.session.commit()
            print(f"✓ Created {len(questions)} sample questions and general exam")

        seed_exam_collection(teacher, BCA_SAMPLE_PAPERS, 'BCA sample papers')
        seed_exam_collection(teacher, BCA_MOCK_TESTS, 'BCA mock tests')

        print("\n✓ Database initialized successfully!")
        print("\nSample Test Credentials:")
        print("=" * 50)
        print("\nTeacher Account:")
        print("  Email: teacher@example.com")
        print("  Password: teacher123")
        print("\nStudent Account:")
        print("  Email: student@example.com")
        print("  Password: student123")
        print("=" * 50)

if __name__ == '__main__':
    init_database()
