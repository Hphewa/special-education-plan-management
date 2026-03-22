import apiClient, { unwrapResponse } from './apiClient';

const translationService = {
  async translateText(payload) {
    const response = await apiClient.post('/translate', payload);
    return unwrapResponse(response);
  },
};

export default translationService;
