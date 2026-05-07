import React, { useState, useEffect } from 'react';
import { Container, Card, ListGroup, Button, Row, Col, Nav, Form, Badge } from 'react-bootstrap';
import { authAPI, examAPI } from '../api';
import './Dashboard.css';

function Dashboard({ user, onLogout, onNavigate }) {
  const [results, setResults] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loadingResults, setLoadingResults] = useState(true);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [selectedSamplePaperId, setSelectedSamplePaperId] = useState('');
  const [selectedMockPaperId, setSelectedMockPaperId] = useState('');

  useEffect(() => {
    if (activeTab === 'results') {
      fetchResults();
    }

    if (activeTab === 'exams' || activeTab === 'papers' || activeTab === 'mock') {
      fetchPapers();
    }
  }, [activeTab]);

  useEffect(() => {
    const samplePapers = papers.filter((paper) => !paper.title.toLowerCase().includes('mock'));
    const mockPapers = papers.filter((paper) => paper.title.toLowerCase().includes('mock'));

    if (!selectedSamplePaperId && samplePapers.length > 0) {
      setSelectedSamplePaperId(String(samplePapers[0].id));
    }

    if (!selectedMockPaperId && mockPapers.length > 0) {
      setSelectedMockPaperId(String(mockPapers[0].id));
    }
  }, [papers, selectedSamplePaperId, selectedMockPaperId]);

  const fetchResults = async () => {
    try {
      const response = await examAPI.getMyResults();
      setResults(response.data.results || []);
    } catch (err) {
      console.error('Error fetching results:', err);
    } finally {
      setLoadingResults(false);
    }
  };

  const fetchPapers = async () => {
    try {
      setLoadingPapers(true);
      const response = await examAPI.getAvailableExams();
      const available = response.data.exams || [];
      setPapers(available);
    } catch (err) {
      console.error('Error fetching papers:', err);
    } finally {
      setLoadingPapers(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
      localStorage.removeItem('user');
      onLogout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handlePaperChange = (paperId, setPaperId) => {
    setPaperId(paperId);
  };

  const handleStartPaper = async (paper) => {
    if (!paper) return;

    try {
      const response = await examAPI.startExam(paper.id);
      onNavigate('exam', {
        exam_id: paper.id,
        result_id: response.data.result_id,
        questions: response.data.questions,
        duration_minutes: response.data.duration_minutes
      });
    } catch (err) {
      const errorData = err.response?.data;
      
      // Check if face validation is required
      if (err.response?.status === 403 && errorData?.face_validation_required) {
        // Navigate to face validation
        onNavigate('face-validation', {
          resultId: errorData.result_id,
          examId: paper.id,
          examData: {
            exam_id: paper.id,
            result_id: errorData.result_id
          }
        });
      } else {
        console.error('Error starting paper:', err);
        alert(errorData?.error || 'Failed to start paper');
      }
    }
  };

  const samplePapers = papers.filter((paper) => !paper.title.toLowerCase().includes('mock'));
  const mockPapers = papers.filter((paper) => paper.title.toLowerCase().includes('mock'));
  const selectedSamplePaper = samplePapers.find((paper) => String(paper.id) === String(selectedSamplePaperId)) || samplePapers[0] || null;
  const selectedMockPaper = mockPapers.find((paper) => String(paper.id) === String(selectedMockPaperId)) || mockPapers[0] || null;

  const renderPaperSection = (title, subtitle, paperList, selectedId, setSelectedId, selectedPaper) => (
    <Card className="content-card">
      <Card.Body>
        <h3>{title}</h3>
        <p className="text-muted mt-3">{subtitle}</p>

        {loadingPapers ? (
          <p>Loading papers...</p>
        ) : paperList.length === 0 ? (
          <p className="text-muted">No papers available yet.</p>
        ) : (
                  <>
                    <Row className="g-3 mt-2">
            <Col md={7}>
              <Form.Group className="mb-3">
                <Form.Label>Choose Paper</Form.Label>
                <Form.Select
                  value={selectedId}
                  onChange={(e) => handlePaperChange(e.target.value, setSelectedId)}
                >
                  {paperList.map((paper) => (
                    <option key={paper.id} value={paper.id}>
                      {paper.title}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>

              {selectedPaper && (
                <Card className="border-0 shadow-sm mt-3">
                  <Card.Body>
                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                      <div>
                        <h5 className="mb-1">{selectedPaper.title}</h5>
                        <p className="text-muted mb-0">{selectedPaper.description}</p>
                      </div>
                      <div className="text-end">
                        <div><strong>Duration:</strong> {selectedPaper.duration_minutes} min</div>
                        <div><strong>Questions:</strong> {selectedPaper.questions_count || selectedPaper.total_questions || 10}</div>
                      </div>
                    </div>

                    <div className="mt-3 d-flex flex-wrap gap-2">
                      {(selectedPaper.subjects || []).map((subject) => (
                        <Badge bg="primary" key={subject} pill>
                          {subject}
                        </Badge>
                      ))}
                    </div>

                    <Button className="mt-4" variant="success" onClick={() => handleStartPaper(selectedPaper)}>
                      Start Test
                    </Button>
                  </Card.Body>
                </Card>
              )}
            </Col>

            <Col md={5}>
              <Card className="border-0 shadow-sm">
                <Card.Body>
                  <h6 className="mb-3">Included BCA subjects</h6>
                  <div className="d-flex flex-wrap gap-2">
                    {Array.from(new Set(paperList.flatMap((paper) => paper.subjects || []))).map((subject) => (
                      <Badge bg="secondary" key={subject} pill>
                        {subject}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-muted mt-3 mb-0">
                    These papers are enabled with camera proctoring and face detection.
                  </p>
                </Card.Body>
              </Card>
            </Col>
          </Row>
                  </>
        )}
      </Card.Body>
    </Card>
  );

  return (
    <Container fluid className="dashboard-container py-4">
      {/* Header with Branding */}
      <div className="dashboard-header mb-4">
        <div className="d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <div className="brand-logo">
              <span className="logo-icon">🎓</span>
            </div>
            <div>
              <h1 className="brand-title">InvigExam AI</h1>
              <p className="brand-subtitle">Smart Invigilation System</p>
            </div>
          </div>
          <div className="user-info">
            <div className="user-avatar">
              <span className="avatar-circle">{user?.full_name?.charAt(0).toUpperCase()}</span>
            </div>
            <div>
              <div>Welcome, {user?.full_name}!</div>
              <Button variant="outline-danger" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Row className="g-4">
        {/* Sidebar Navigation */}
        <Col md={3}>
          <Card className="navigation-card">
            <Nav className="flex-column">
              <Nav.Link
                onClick={() => setActiveTab('home')}
                className={activeTab === 'home' ? 'active' : ''}
              >
                📊 Home
              </Nav.Link>
              {user?.role === 'student' && (
                <>
                  <Nav.Link
                    onClick={() => setActiveTab('exams')}
                    className={activeTab === 'exams' ? 'active' : ''}
                  >
                    📝 Available Exams
                  </Nav.Link>
                  <Nav.Link
                    onClick={() => setActiveTab('mock')}
                    className={activeTab === 'mock' ? 'active' : ''}
                  >
                    🧪 Mock Tests
                  </Nav.Link>
                  <Nav.Link
                    onClick={() => setActiveTab('papers')}
                    className={activeTab === 'papers' ? 'active' : ''}
                  >
                    📄 Test Papers
                  </Nav.Link>
                  <Nav.Link
                    onClick={() => setActiveTab('results')}
                    className={activeTab === 'results' ? 'active' : ''}
                  >
                    📈 Results
                  </Nav.Link>
                </>
              )}
              {user?.role === 'teacher' && (
                <>
                  <Nav.Link
                    onClick={() => onNavigate('admin')}
                    className="admin-nav"
                  >
                    🔧 Teacher Panel
                  </Nav.Link>
                </>
              )}
            </Nav>
          </Card>
        </Col>

        {/* Main Content */}
        <Col md={9}>
          {activeTab === 'home' && (
            <Card className="content-card">
              <Card.Body>
                <h3>Welcome to AI Proctoring System</h3>
                <p className="mt-3">
                  This system uses AI-based face detection to monitor students during exams.
                </p>
                <div className="info-boxes mt-4">
                  <Card className="info-box mb-3">
                    <Card.Body>
                      <h5>🎓 Features</h5>
                      <ul>
                        <li>Real-time face detection during exams</li>
                        <li>MCQ-based questions</li>
                        <li>Countdown timer</li>
                        <li>Automatic submission on time end</li>
                        <li>Detailed proctoring reports</li>
                      </ul>
                    </Card.Body>
                  </Card>
                  <Card className="info-box">
                    <Card.Body>
                      <h5>⚠️ Violation Detection</h5>
                      <ul>
                        <li>No Face Detected</li>
                        <li>Multiple Faces Detected</li>
                        <li>Suspicious Activity</li>
                      </ul>
                    </Card.Body>
                  </Card>
                </div>
              </Card.Body>
            </Card>
          )}

          {(activeTab === 'exams' || activeTab === 'papers') && user?.role === 'student' && (
            renderPaperSection(
              'BCA Sample Papers',
              'Select a sample paper and start it to launch the exam with camera proctoring.',
              samplePapers,
              selectedSamplePaperId,
              setSelectedSamplePaperId,
              selectedSamplePaper
            )
          )}

          {activeTab === 'mock' && user?.role === 'student' && (
            renderPaperSection(
              'BCA Mock Tests',
              'Choose a mock test with new questions for the same BCA subject and start it with proctoring.',
              mockPapers,
              selectedMockPaperId,
              setSelectedMockPaperId,
              selectedMockPaper
            )
          )}

          {activeTab === 'results' && user?.role === 'student' && (
            <Card className="content-card">
              <Card.Body>
                <h3>Your Exam Results</h3>
                {loadingResults ? (
                  <p>Loading results...</p>
                ) : results.length === 0 ? (
                  <p className="text-muted">No results yet</p>
                ) : (
                  <ListGroup className="mt-3">
                    {results.map((result) => (
                      <ListGroup.Item key={result.id} className="result-item">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <h6>Exam #{result.exam_id}</h6>
                            <small className="text-muted">
                              Score: {result.score?.toFixed(2)}% | Status: {result.status}
                            </small>
                          </div>
                          <Button size="sm" variant="primary" onClick={() => onNavigate('result', result.id)}>
                            View Details
                          </Button>
                        </div>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </Card.Body>
            </Card>
          )}
        </Col>
      </Row>
    </Container>
  );
}

export default Dashboard;
