import axios from 'axios';

// API base URL
const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance with credentials
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true
});

// Authentication APIs
export const authAPI = {
  login: (email, password) => 
    api.post('/auth/login', { email, password }),
  
  register: (email, password, full_name, role = 'student') =>
    api.post('/auth/register', { email, password, full_name, role }),
  
  logout: () =>
    api.post('/auth/logout'),
  
  getCurrentUser: () =>
    api.get('/auth/me'),
  
  getMe: () =>
    api.get('/auth/current')
};

// Exam APIs
export const examAPI = {
  getAllQuestions: (page = 1, per_page = 20) =>
    api.get('/exam/all-questions', { params: { page, per_page } }),

  getAvailableExams: () =>
    api.get('/exam/available'),
  
  startExam: (exam_id, result_id = null) =>
    api.post('/exam/start', { exam_id, result_id }),
  
  submitExam: (result_id, answers) =>
    api.post('/exam/submit', { result_id, answers }),
  
  getResult: (result_id) =>
    api.get(`/exam/result/${result_id}`),
  
  getMyResults: () =>
    api.get('/exam/my-results')
};

// Proctoring APIs
export const proctoringAPI = {
  detectFace: (image, result_id = null) =>
    api.post('/proctoring/detect', { image, result_id }),
  
  validateFace: (result_id, image) =>
    api.post('/proctoring/validate-face', { result_id, image }),
  
  getLogs: (result_id) =>
    api.get(`/proctoring/logs/${result_id}`),
  
  getSummary: (result_id) =>
    api.get(`/proctoring/summary/${result_id}`)
};

// Admin APIs
export const adminAPI = {
  addQuestion: (questionData) =>
    api.post('/admin/add-question', questionData),
  
  getQuestions: (page = 1, per_page = 20) =>
    api.get('/admin/questions', { params: { page, per_page } }),
  
  createExam: (examData) =>
    api.post('/admin/create-exam', examData),
  
  getExams: () =>
    api.get('/admin/exams'),
  
  getStudentResults: () =>
    api.get('/admin/student-results'),
  
  getStudentResultDetail: (result_id) =>
    api.get(`/admin/student-result/${result_id}`),
  
  getDashboard: () =>
    api.get('/admin/dashboard')
};

export default api;
