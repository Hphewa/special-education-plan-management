import apiClient, { unwrapResponse } from './apiClient';

const activityService = {
  async getAll(params) {
    const response = await apiClient.get('/activities', { params });
    return unwrapResponse(response);
  },
};

export default activityService;
