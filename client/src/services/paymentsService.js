import apiClient, { unwrapResponse } from './apiClient';

const paymentsService = {
  async uploadSlip(studentId, file) {
    const formData = new FormData();
    formData.append('slip', file);

    const response = await apiClient.post(`/payments/students/${studentId}/slip`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return unwrapResponse(response);
  },
  async approveSlip(studentId) {
    const response = await apiClient.put(`/payments/students/${studentId}/approve`);
    return unwrapResponse(response);
  },
  async rejectSlip(studentId) {
    const response = await apiClient.put(`/payments/students/${studentId}/reject`);
    return unwrapResponse(response);
  },
  async createCheckoutSession(studentId) {
    const response = await apiClient.post('/payments/stripe/checkout-session', { studentId });
    return unwrapResponse(response);
  },
};

export default paymentsService;
