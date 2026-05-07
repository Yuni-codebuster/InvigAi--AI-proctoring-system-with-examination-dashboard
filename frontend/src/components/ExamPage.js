import React, { useState, useEffect, useRef } from 'react';
import { Container, Card, Row, Col, Button, Alert, ProgressBar, ListGroup } from 'react-bootstrap';
import { examAPI, proctoringAPI } from '../api';
import './ExamPage.css';

function ExamPage({ examId, resultId, questions = [], duration = 30, onSubmit }) {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(duration * 60); // in seconds
  const [cameraActive, setCameraActive] = useState(false);
  const [violations, setViolations] = useState([]);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const detectionIntervalRef = useRef(null);

  // Timer countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Start camera and face detection
  useEffect(() => {
    startCamera();

    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);

        // Start face detection every 2 seconds
        detectionIntervalRef.current = setInterval(() => {
          captureAndDetect();
        }, 2000);
      }
    } catch (err) {
      console.error('Camera error:', err);
      alert('Please allow camera access to continue with the exam');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
      setCameraActive(false);
    }

    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }
  };

  const captureAndDetect = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      const ctx = canvasRef.current.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, 320, 240);

      const imageData = canvasRef.current.toDataURL('image/jpeg');

      // Send to backend for face detection
      const response = await proctoringAPI.detectFace(imageData, resultId);

      const detection = response.data;

      // Log violations
      if (detection.status !== 'normal') {
        const newViolation = {
          timestamp: new Date().toLocaleTimeString(),
          type: detection.status,
          details: `${detection.faces_detected} face(s) detected`
        };
        setViolations((prev) => [...prev, newViolation]);
      }
    } catch (err) {
      console.error('Detection error:', err);
    }
  };

  const handleAnswer = (answer) => {
    const question = questions[currentQuestionIdx];
    setAnswers({
      ...answers,
      [question.id]: answer
    });
  };

  const handleNext = () => {
    if (currentQuestionIdx < questions.length - 1) {
      setCurrentQuestionIdx(currentQuestionIdx + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIdx > 0) {
      setCurrentQuestionIdx(currentQuestionIdx - 1);
    }
  };

  const handleSubmit = async () => {
    stopCamera();

    try {
      await examAPI.submitExam(resultId, answers);
      onSubmit(resultId);
    } catch (err) {
      alert('Error submitting exam: ' + err.message);
    }
  };

  const currentQuestion = questions[currentQuestionIdx];
  const progress = ((currentQuestionIdx + 1) / questions.length) * 100;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <Container fluid className="exam-page py-4">
      <Row className="g-3">
        {/* Main Exam Area */}
        <Col lg={8}>
          <Card className="exam-card">
            <Card.Header className="exam-header">
              <div className="d-flex justify-content-between align-items-center">
                <h4>Question {currentQuestionIdx + 1} of {questions.length}</h4>
                <div className={`timer ${timeLeft < 60 ? 'timer-warning' : ''}`}>
                  {minutes}:{seconds.toString().padStart(2, '0')}
                </div>
              </div>
              <ProgressBar now={progress} className="mt-2" />
            </Card.Header>

            {currentQuestion && (
              <Card.Body className="exam-body">
                <h5 className="question-text mb-4">{currentQuestion.question_text}</h5>

                <div className="options">
                  {['A', 'B', 'C', 'D'].map((option) => (
                    <div
                      key={option}
                      className={`option ${
                        answers[currentQuestion.id] === option ? 'selected' : ''
                      }`}
                      onClick={() => handleAnswer(option)}
                    >
                      <input
                        type="radio"
                        name="answer"
                        value={option}
                        checked={answers[currentQuestion.id] === option}
                        onChange={() => handleAnswer(option)}
                      />
                      <span className="option-label">
                        {option}. {currentQuestion[`option_${option.toLowerCase()}`]}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="button-group mt-4">
                  <Button onClick={handlePrev} disabled={currentQuestionIdx === 0}>
                    ← Previous
                  </Button>

                  {currentQuestionIdx === questions.length - 1 ? (
                    <Button variant="success" onClick={handleSubmit}>
                      Submit Exam
                    </Button>
                  ) : (
                    <Button onClick={handleNext}>
                      Next →
                    </Button>
                  )}
                </div>
              </Card.Body>
            )}
          </Card>
        </Col>

        {/* Sidebar - Camera & Violations */}
        <Col lg={4}>
          {/* Camera Feed */}
          <Card className="mb-3">
            <Card.Header>
              <h6>📹 Camera Feed</h6>
            </Card.Header>
            <Card.Body className="camera-area">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="camera-video"
                style={{ display: cameraActive ? 'block' : 'none' }}
              />
              <canvas
                ref={canvasRef}
                width="320"
                height="240"
                style={{ display: 'none' }}
              />
              {!cameraActive && (
                <div className="camera-off">
                  📹 Camera is off
                </div>
              )}
            </Card.Body>
          </Card>

          {/* Violations Log */}
          <Card className="violations-card">
            <Card.Header>
              <h6>⚠️ Activity Log ({violations.length})</h6>
            </Card.Header>
            <Card.Body className="violations-body">
              {violations.length === 0 ? (
                <p className="text-muted">No violations detected</p>
              ) : (
                <ListGroup className="violation-list">
                  {violations.slice(-5).map((v, idx) => (
                    <ListGroup.Item key={idx} className="violation-item">
                      <small>
                        <strong>{v.type.toUpperCase()}</strong>
                        <br />
                        {v.timestamp}
                        <br />
                        <span className="text-muted">{v.details}</span>
                      </small>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default ExamPage;
