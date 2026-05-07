"""
AI-Based Online Proctoring Examination System
Flask Backend Application
"""

from flask import Flask, jsonify, render_template
from flask_cors import CORS
from config import config
from models import db
from routes.auth import auth_bp
from routes.exam import exam_bp
from routes.proctoring import proctoring_bp
from routes.admin import admin_bp
import os

# Initialize Flask app
app = Flask(__name__)

# Load configuration
app.config.from_object(config)

# Initialize extensions
db.init_app(app)
CORS(app, supports_credentials=True, origins=['http://localhost:3000', 'http://127.0.0.1:3000'])

# Register blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(exam_bp)
app.register_blueprint(proctoring_bp)
app.register_blueprint(admin_bp)


@app.before_request
def create_tables():
    """Create database tables before first request"""
    db.create_all()


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'AI Proctoring System is running'
    }), 200


@app.route('/api', methods=['GET'])
def api_info():
    """API information"""
    return jsonify({
        'name': 'AI-Based Online Proctoring Examination System',
        'version': '1.0.0',
        'description': 'Flask backend for proctored exams with face detection'
    }), 200


@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({'error': 'Resource not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    return jsonify({'error': 'Internal server error'}), 500


@app.errorhandler(403)
def forbidden(error):
    """Handle 403 errors"""
    return jsonify({'error': 'Forbidden'}), 403


if __name__ == '__main__':
    # Create app context and initialize database
    with app.app_context():
        db.create_all()
        print("Database initialized!")
    
    # Run the Flask development server
    print("Starting AI Proctoring System Backend...")
    print("Server running at http://localhost:5000")
    print("API documentation available at http://localhost:5000/api")
    app.run(debug=True, host='0.0.0.0', port=5000)
