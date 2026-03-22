import apiClient, { unwrapResponse } from './apiClient';

const reviewsService = {
  async getAll(params) {
    const response = await apiClient.get('/meetings', { params });
    return unwrapResponse(response);
  },
  async getParentOverview() {
    const response = await apiClient.get('/meetings/my/parent');
    return unwrapResponse(response);
  },
};

export default reviewsService;
