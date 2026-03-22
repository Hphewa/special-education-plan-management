import apiClient, { unwrapResponse } from './apiClient';

const studentsService = {
  async getAll(params) {
    const response = await apiClient.get('/students', { params });
    return unwrapResponse(response);
  },
  async getMineAsTeacher() {
    const response = await apiClient.get('/students/my/teacher');
    return unwrapResponse(response);
  },
  async getMineAsParent() {
    const response = await apiClient.get('/students/my/parent');
    return unwrapResponse(response);
  },
  async getById(studentId) {
    const response = await apiClient.get(`/students/${studentId}`);
    return unwrapResponse(response);
  },
};

export default studentsService;
