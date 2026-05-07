import React, { useState, useEffect } from 'react';
import { authAPI } from './api';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import ExamPage from './components/ExamPage';
import ResultPage from './components/ResultPage';
import AdminPanel from './components/AdminPanel';
import FaceValidation from './components/FaceValidation';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentView, setCurrentView] = useState('login');
  const [examData, setExamData] = useState(null);
  const [resultId, setResultId] = useState(null);
  const [faceValidationData, setFaceValidationData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is already logged in on mount
  useEffect(() => {
    checkAuthentication();
  }, []);

  const checkAuthentication = async () => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        const user = JSON.parse(storedUser);
        setCurrentUser(user);
        setCurrentView('dashboard');
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
    localStorage.removeItem('user');
  };

  const handleNavigate = (view, data = null) => {
    setCurrentView(view);
    if (data) {
      if (view === 'result') {
        setResultId(data);
      } else if (view === 'face-validation') {
        setFaceValidationData(data);
      } else {
        setExamData(data);
      }
    }
  };

  const handleExamSubmit = (resultId) => {
    setResultId(resultId);
    setCurrentView('result');
  };

  const handleFaceValidationComplete = (examData) => {
    // After face validation, proceed to exam with the exam data
    setCurrentView('exam');
    setExamData({
      exam_id: examData.exam_id,
      result_id: examData.result_id,
      questions: examData.questions,
      duration_minutes: examData.duration_minutes
    });
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      {currentView === 'login' && (
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      )}

      {currentView === 'dashboard' && currentUser && (
        <Dashboard
          user={currentUser}
          onLogout={handleLogout}
          onNavigate={handleNavigate}
        />
      )}

      {currentView === 'face-validation' && currentUser && faceValidationData && (
        <FaceValidation
          resultId={faceValidationData.resultId}
          examId={faceValidationData.examId}
          onValidationComplete={handleFaceValidationComplete}
          onCancel={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'exam' && currentUser && examData && (
        <ExamPage
          examId={examData.exam_id}
          resultId={examData.result_id}
          questions={examData.questions}
          duration={examData.duration_minutes}
          onSubmit={handleExamSubmit}
        />
      )}

      {currentView === 'result' && currentUser && resultId && (
        <ResultPage
          resultId={resultId}
          onBack={() => setCurrentView('dashboard')}
        />
      )}

      {currentView === 'admin' && currentUser && currentUser.role === 'teacher' && (
        <AdminPanel
          user={currentUser}
          onBack={() => setCurrentView('dashboard')}
        />
      )}
    </div>
  );
}

export default App;
