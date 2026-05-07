import React, { useState, useEffect } from 'react';
import { Container, Card, Row, Col, ListGroup, Alert, Badge, Button } from 'react-bootstrap';
import { examAPI, proctoringAPI } from '../api';
import './ResultPage.css';

function ResultPage({ resultId, onBack }) {
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResult();
  }, [resultId]);

  const fetchResult = async () => {
    try {
      setLoading(true);

      // Fetch exam result
      const resultRes = await examAPI.getResult(resultId);
      setResult(resultRes.data.result);

      // Fetch proctoring logs
      const logsRes = await proctoringAPI.getLogs(resultId);
      setLogs(logsRes.data.logs);

      // Fetch proctoring summary
      const summaryRes = await proctoringAPI.getSummary(resultId);
      setSummary(summaryRes.data);
    } catch (err) {
      console.error('Error fetching result:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Normal':
        return 'success';
      case 'Suspicious':
        return 'warning';
      case 'Cheating':
        return 'danger';
      default:
        return 'secondary';
    }
  };

  if (loading) {
    return <Container className="text-center py-5">Loading results...</Container>;
  }

  return (
    <Container fluid className="result-page py-4">
      {/* Header */}
      <div className="mb-4">
        <Button variant="outline-secondary" onClick={onBack} className="mb-3">
          ← Back to Dashboard
        </Button>
        <h2>Exam Result</h2>
      </div>

      {/* Result Summary */}
      <Row className="mb-4">
        <Col lg={8}>
          <Card className="result-card">
            <Card.Body>
              <Row className="text-center">
                <Col sm={6} className="mb-3">
                  <h6 className="text-muted">Overall Score</h6>
                  <h2 className="score">{result?.score.toFixed(2)}%</h2>
                </Col>
                <Col sm={6} className="mb-3">
                  <h6 className="text-muted">Status</h6>
                  <Badge bg={getStatusColor(result?.status)} className="status-badge">
                    {result?.status}
                  </Badge>
                </Col>
              </Row>
              <hr />
              <Row className="text-center">
                <Col sm={4}>
                  <h6 className="text-muted">Correct Answers</h6>
                  <h4>{result?.correct_answers} / {result?.total_questions}</h4>
                </Col>
                <Col sm={4}>
                  <h6 className="text-muted">Violations Detected</h6>
                  <h4 className="text-danger">{result?.violations_count}</h4>
                </Col>
                <Col sm={4}>
                  <h6 className="text-muted">Completion</h6>
                  <h6>✓ Submitted</h6>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>

        {/* Proctoring Summary */}
        <Col lg={4}>
          <Card className="summary-card">
            <Card.Header>
              <h5>📊 Proctoring Summary</h5>
            </Card.Header>
            <Card.Body>
              <div className="summary-item">
                <span>Total Checks</span>
                <strong>{summary?.total_checks}</strong>
              </div>
              <div className="summary-item">
                <span>Violations Detected</span>
                <strong className="text-danger">{summary?.violations}</strong>
              </div>

              {/* Violation Percentages */}
              {summary?.violation_percentages && (
                <div className="mt-3 pt-3 border-top">
                  <h6>Violation Breakdown</h6>
                  <div className="violation-percentage">
                    <div className="d-flex justify-content-between mb-2">
                      <span>No Face Detected</span>
                      <Badge bg={summary.violation_percentages.no_face > 35 ? 'danger' : 'warning'}>
                        {summary.violation_percentages.no_face.toFixed(1)}%
                      </Badge>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span>Multiple Faces</span>
                      <Badge bg={summary.violation_percentages.multiple_faces > 20 ? 'danger' : 'warning'}>
                        {summary.violation_percentages.multiple_faces.toFixed(1)}%
                      </Badge>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span>Suspicious Activity</span>
                      <Badge bg={summary.violation_percentages.suspicious_activity > 50 ? 'danger' : 'warning'}>
                        {summary.violation_percentages.suspicious_activity.toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Cheating Detection */}
              {summary?.cheating_detected !== undefined && (
                <div className="mt-3 pt-3 border-top">
                  <h6>Cheating Detection</h6>
                  <div className="cheating-status mb-2">
                    <Alert 
                      variant={summary.cheating_detected ? 'danger' : 'success'}
                      className="mb-0 py-2"
                    >
                      <strong>
                        {summary.cheating_detected ? '⚠️ CHEATING DETECTED' : '✓ No Cheating Detected'}
                      </strong>
                    </Alert>
                  </div>
                  {summary.cheating_indicators && summary.cheating_indicators.length > 0 && (
                    <div className="cheating-indicators">
                      <small className="text-muted">
                        {summary.cheating_indicators.map((indicator, idx) => (
                          <div key={idx} className="indicator-item">
                            • {indicator}
                          </div>
                        ))}
                      </small>
                    </div>
                  )}
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Violation Timeline */}
      {summary?.timeline && summary.timeline.length > 0 && (
        <Row className="mb-4">
          <Col>
            <Card className="timeline-card">
              <Card.Header>
                <h5>📝 Event Timeline</h5>
              </Card.Header>
              <Card.Body>
                <div className="timeline">
                  {summary.timeline.map((event, idx) => (
                    <div key={idx} className="timeline-item">
                      <div className="timeline-marker"></div>
                      <div className="timeline-content">
                        <div className="event-type">
                          {event.event === 'normal' ? '✓ Normal' : '⚠️ ' + event.event.replace('_', ' ')}
                        </div>
                        <div className="event-time">{event.time}</div>
                        {event.details && <div className="event-details">{event.details}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Detailed Logs */}
      {logs && logs.length > 0 && (
        <Row>
          <Col>
            <Card className="logs-card">
              <Card.Header>
                <h5>🔍 Detailed Logs</h5>
              </Card.Header>
              <Card.Body>
                <div className="logs-table">
                  <table className="w-100">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Event</th>
                        <th>Faces Detected</th>
                        <th>Confidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log.id}>
                          <td>{log.timestamp}</td>
                          <td>
                            <Badge bg={log.event_type === 'normal' ? 'success' : 'warning'}>
                              {log.event_type}
                            </Badge>
                          </td>
                          <td>{log.face_count}</td>
                          <td>{(log.confidence * 100).toFixed(0)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Final Verdict */}
      <Row className="mt-4">
        <Col>
          <Alert
            variant={getStatusColor(result?.status)}
            className="final-verdict"
          >
            <h5>Final Verdict</h5>
            {result?.status === 'Normal' && (
              <p>✓ No suspicious activity detected. Your exam has been recorded successfully.</p>
            )}
            {result?.status === 'Suspicious' && (
              <p>⚠️ Some suspicious activity was detected during the exam. Please check the timeline for details.</p>
            )}
            {result?.status === 'Cheating' && (
              <p>✗ Multiple violations were detected during the exam. The results have been flagged for review.</p>
            )}
          </Alert>
        </Col>
      </Row>
    </Container>
  );
}

export default ResultPage;
