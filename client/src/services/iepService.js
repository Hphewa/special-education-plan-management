import apiClient, { unwrapResponse } from './apiClient';

const iepService = {
  async getAll(params) {
    const response = await apiClient.get('/iep-plans', { params });
    return unwrapResponse(response);
  },
  async getById(iepId, params) {
    const response = await apiClient.get(`/iep-plans/${iepId}`, { params });
    return unwrapResponse(response);
  },
};

export default iepService;
