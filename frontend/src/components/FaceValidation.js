import React, { useEffect, useRef, useState } from 'react';
import { Container, Card, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import { proctoringAPI, examAPI } from '../api';
import './FaceValidation.css';

function FaceValidation({ resultId, examId, onValidationComplete, onCancel }) {
  const [status, setStatus] = useState('ready'); // ready | validating | success | error
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [cameraActive, setCameraActive] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // 🎥 Start camera on mount
  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;

        // Don’t block on play(); just try and continue
        videoRef.current.play().catch(() => {});

        // 🔥 IMPORTANT: set active immediately (don’t wait for events)
        setCameraActive(true);
      }
    } catch (err) {
      console.error('Camera error:', err);
      setErrorMessage('Camera access denied or not available.');
      setStatus('error');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const captureAndValidate = async () => {
    if (!videoRef.current || !canvasRef.current || !cameraActive) {
      setErrorMessage('Camera not ready. Please try again.');
      setStatus('error');
      return;
    }

    try {
      setStatus('validating');
      setErrorMessage('');
      setSuccessMessage('');

      const video = videoRef.current;
      const canvas = canvasRef.current;

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = canvas.toDataURL('image/jpeg');

      const res = await proctoringAPI.validateFace(resultId, imageData);

      if (res.data?.success) {
        setStatus('success');
        setSuccessMessage('✓ Face validated successfully!');

        setTimeout(async () => {
          try {
            const examRes = await examAPI.startExam(examId, resultId);
            onValidationComplete({
              result_id: resultId,
              exam_id: examId,
              questions: examRes.data.questions,
              duration_minutes: examRes.data.duration_minutes,
            });
          } catch (e) {
            console.error(e);
            setErrorMessage('Failed to load exam');
            setStatus('error');
          }
        }, 1200);
      } else {
        setStatus('error');
        setErrorMessage(res.data?.error || 'Face validation failed');
      }
    } catch (e) {
      console.error(e);
      setStatus('error');
      setErrorMessage('Error validating face');
    }
  };

  const retry = () => {
    setStatus('ready');
    setErrorMessage('');
    setSuccessMessage('');
    startCamera();
  };

  return (
    <Container fluid className="face-validation-container py-5">
      <Row className="justify-content-center">
        <Col md={6}>
          <Card className="face-validation-card shadow">
            <Card.Header className="face-validation-header">
              <h3>📸 Face Verification Required</h3>
              <p>Please capture your face</p>
            </Card.Header>

            <Card.Body>
              {/* 🔥 ALWAYS render video (no conditional hide) */}
              <div className="camera-container mb-4">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="camera-video"
                />
                <canvas ref={canvasRef} style={{ display: 'none' }} />

                {/* Overlay message only */}
                {!cameraActive && (
                  <div className="camera-placeholder">
                    Starting camera...
                  </div>
                )}
              </div>

              {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}
              {successMessage && <Alert variant="success">{successMessage}</Alert>}

              {status === 'validating' && (
                <div className="text-center">
                  <Spinner animation="border" />
                </div>
              )}
            </Card.Body>

              <Card.Footer>
                {status === 'success' ? (
                  <Button disabled className="w-100">
                    Proceeding...
                  </Button>
                ) : status === 'validating' ? (
                  <Button disabled className="w-100">
                    Validating...
                  </Button>
                ) : status === 'error' ? (
                  <>
                    <Button onClick={retry} className="w-100 mb-2">
                      Retry
                    </Button>
                    <Button onClick={onCancel} variant="secondary" className="w-100">
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={captureAndValidate}
                      disabled={!cameraActive}
                      className="w-100 mb-2"
                    >
                      Capture & Validate
                    </Button>
                    <Button onClick={onCancel} variant="secondary" className="w-100">
                      Cancel
                    </Button>
                  </>
                )}
              </Card.Footer>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default FaceValidation;