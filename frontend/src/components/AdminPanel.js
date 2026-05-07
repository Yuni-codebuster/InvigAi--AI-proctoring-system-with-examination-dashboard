import React, { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Form, Button, ListGroup, Alert, Modal, Tab, Tabs } from 'react-bootstrap';
import { adminAPI } from '../api';
import { BCA_SUBJECTS } from '../data/bcaSamplePapers';
import './AdminPanel.css';

function AdminPanel({ user, onBack }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [exams, setExams] = useState([]);
  const [studentResults, setStudentResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [showCreateExam, setShowCreateExam] = useState(false);

  // Form states
  const [questionForm, setQuestionForm] = useState({
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_answer: 'A',
    subject: 'General',
    difficulty: 'Medium'
  });

  const [examForm, setExamForm] = useState({
    title: '',
    description: '',
    duration_minutes: 30,
    passing_percentage: 50.0,
    question_ids: []
  });

  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load data based on active tab
  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadDashboard();
    } else if (activeTab === 'questions') {
      loadQuestions();
    } else if (activeTab === 'exams') {
      loadExams();
    } else if (activeTab === 'results') {
      loadStudentResults();
    }
  }, [activeTab]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getDashboard();
      setDashboard(res.data.statistics);
    } catch (err) {
      setError('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loadQuestions = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getQuestions();
      setQuestions(res.data.questions);
    } catch (err) {
      setError('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const loadExams = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getExams();
      setExams(res.data.exams);
    } catch (err) {
      setError('Failed to load exams');
    } finally {
      setLoading(false);
    }
  };

  const loadStudentResults = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getStudentResults();
      setStudentResults(res.data.results);
    } catch (err) {
      setError('Failed to load student results');
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await adminAPI.addQuestion(questionForm);
      setSuccess('Question added successfully!');
      setShowAddQuestion(false);
      setQuestionForm({
        question_text: '',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_answer: 'A',
        subject: 'General',
        difficulty: 'Medium'
      });
      loadQuestions();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add question');
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (selectedQuestions.length === 0) {
      setError('Please select at least one question');
      return;
    }

    try {
      const examData = {
        ...examForm,
        question_ids: selectedQuestions
      };
      await adminAPI.createExam(examData);
      setSuccess('Exam created successfully!');
      setShowCreateExam(false);
      setExamForm({
        title: '',
        description: '',
        duration_minutes: 30,
        passing_percentage: 50.0,
        question_ids: []
      });
      setSelectedQuestions([]);
      loadExams();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create exam');
    }
  };

  return (
    <Container fluid className="admin-panel py-4">
      <div className="admin-header mb-4">
        <Button variant="outline-secondary" onClick={onBack} className="mb-3">
          ← Back to Dashboard
        </Button>
        <h2>Teacher Panel</h2>
        <p className="text-muted">Manage questions, exams, and view student results</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Tabs id="admin-tabs" activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-3">
        {/* Dashboard Tab */}
        <Tab eventKey="dashboard" title="📊 Dashboard">
          {dashboard && !loading && (
            <Row className="g-3">
              <Col md={3}>
                <Card className="stat-card">
                  <Card.Body className="text-center">
                    <h5 className="stat-label">Total Exams</h5>
                    <h2 className="stat-value">{dashboard.total_exams}</h2>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="stat-card">
                  <Card.Body className="text-center">
                    <h5 className="stat-label">Total Questions</h5>
                    <h2 className="stat-value">{dashboard.total_questions}</h2>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="stat-card">
                  <Card.Body className="text-center">
                    <h5 className="stat-label">Students Tested</h5>
                    <h2 className="stat-value">{dashboard.total_students}</h2>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="stat-card">
                  <Card.Body className="text-center">
                    <h5 className="stat-label">Total Results</h5>
                    <h2 className="stat-value">{dashboard.total_results}</h2>
                  </Card.Body>
                </Card>
              </Col>

              {/* Verdict Statistics */}
              <Col md={4}>
                <Card className="stats-breakdown">
                  <Card.Header>
                    <h5>Exam Results Distribution</h5>
                  </Card.Header>
                  <Card.Body>
                    <div className="verdict-stat success">
                      <span>✓ Normal</span>
                      <strong>{dashboard.normal_results}</strong>
                    </div>
                    <div className="verdict-stat warning">
                      <span>⚠️ Suspicious</span>
                      <strong>{dashboard.suspicious_activity}</strong>
                    </div>
                    <div className="verdict-stat danger">
                      <span>✗ Cheating</span>
                      <strong>{dashboard.cheating_flagged}</strong>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          )}
        </Tab>

        {/* Questions Tab */}
        <Tab eventKey="questions" title="❓ Questions">
          <div className="mb-3">
            <Button variant="primary" onClick={() => setShowAddQuestion(true)}>
              + Add New Question
            </Button>
          </div>

          {questions.length === 0 ? (
            <Alert variant="info">No questions yet. Create one to get started!</Alert>
          ) : (
            <Card>
              <Card.Body>
                <ListGroup>
                  {questions.map((q) => (
                    <ListGroup.Item key={q.id} className="question-item">
                      <div>
                        <h6>{q.question_text}</h6>
                        <small className="text-muted">
                          Subject: {q.subject} | Difficulty: {q.difficulty} | Answer: {q.correct_answer}
                        </small>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </Card.Body>
            </Card>
          )}
        </Tab>

        {/* Exams Tab */}
        <Tab eventKey="exams" title="📝 Exams">
          <div className="mb-3">
            <Button variant="primary" onClick={() => setShowCreateExam(true)}>
              + Create New Exam
            </Button>
          </div>

          {exams.length === 0 ? (
            <Alert variant="info">No exams created yet.</Alert>
          ) : (
            <Row className="g-3">
              {exams.map((exam) => (
                <Col md={6} key={exam.id}>
                  <Card className="exam-card">
                    <Card.Body>
                      <h5>{exam.title}</h5>
                      <p className="text-muted">{exam.description}</p>
                      <div className="exam-info">
                        <span>📚 {exam.total_questions} questions</span>
                        <span>⏱️ {exam.duration_minutes} min</span>
                        <span>✓ {exam.passing_percentage}% pass</span>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Tab>

        {/* Results Tab */}
        <Tab eventKey="results" title="📈 Results">
          {studentResults.length === 0 ? (
            <Alert variant="info">No student results yet.</Alert>
          ) : (
            <Card>
              <Card.Body>
                <div className="results-table">
                  <table className="w-100">
                    <thead>
                      <tr>
                        <th>Student Name</th>
                        <th>Exam</th>
                        <th>Score</th>
                        <th>Violations</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentResults.map((result) => (
                        <tr key={result.result_id}>
                          <td>{result.student_name}</td>
                          <td>{result.exam_title}</td>
                          <td>{result.score.toFixed(2)}%</td>
                          <td>
                            {result.violations > 0 ? (
                              <span className="text-danger">⚠️ {result.violations}</span>
                            ) : (
                              <span className="text-success">✓ 0</span>
                            )}
                          </td>
                          <td>
                            <span className={`status-badge ${result.status.toLowerCase()}`}>
                              {result.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card.Body>
            </Card>
          )}
        </Tab>
      </Tabs>

      {/* Add Question Modal */}
      <Modal show={showAddQuestion} onHide={() => setShowAddQuestion(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Add New Question</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Question</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={questionForm.question_text}
                onChange={(e) =>
                  setQuestionForm({ ...questionForm, question_text: e.target.value })
                }
              />
            </Form.Group>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Option A</Form.Label>
                  <Form.Control
                    value={questionForm.option_a}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, option_a: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Option B</Form.Label>
                  <Form.Control
                    value={questionForm.option_b}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, option_b: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Option C</Form.Label>
                  <Form.Control
                    value={questionForm.option_c}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, option_c: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Option D</Form.Label>
                  <Form.Control
                    value={questionForm.option_d}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, option_d: e.target.value })
                    }
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Correct Answer</Form.Label>
                  <Form.Select
                    value={questionForm.correct_answer}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, correct_answer: e.target.value })
                    }
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Subject</Form.Label>
                  <Form.Select
                    value={questionForm.subject}
                    onChange={(e) =>
                      setQuestionForm({ ...questionForm, subject: e.target.value })
                    }
                  >
                    <option value="General">General</option>
                    {BCA_SUBJECTS.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Difficulty</Form.Label>
              <Form.Select
                value={questionForm.difficulty}
                onChange={(e) =>
                  setQuestionForm({ ...questionForm, difficulty: e.target.value })
                }
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddQuestion(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleAddQuestion}>
            Add Question
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Create Exam Modal */}
      <Modal show={showCreateExam} onHide={() => setShowCreateExam(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Create New Exam</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Exam Title</Form.Label>
              <Form.Control
                value={examForm.title}
                onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={examForm.description}
                onChange={(e) => setExamForm({ ...examForm, description: e.target.value })}
              />
            </Form.Group>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Duration (minutes)</Form.Label>
                  <Form.Control
                    type="number"
                    value={examForm.duration_minutes}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        duration_minutes: parseInt(e.target.value)
                      })
                    }
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Passing Percentage</Form.Label>
                  <Form.Control
                    type="number"
                    value={examForm.passing_percentage}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        passing_percentage: parseFloat(e.target.value)
                      })
                    }
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label>Select Questions</Form.Label>
              <div className="questions-list">
                {questions.map((q) => (
                  <Form.Check
                    key={q.id}
                    type="checkbox"
                    label={`${q.question_text} (${q.difficulty})`}
                    checked={selectedQuestions.includes(q.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedQuestions([...selectedQuestions, q.id]);
                      } else {
                        setSelectedQuestions(
                          selectedQuestions.filter((id) => id !== q.id)
                        );
                      }
                    }}
                  />
                ))}
              </div>
            </Form.Group>

            <Alert variant="info">
              Selected: {selectedQuestions.length} questions
            </Alert>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCreateExam(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleCreateExam}>
            Create Exam
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default AdminPanel;
