import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const laboratoryService = {
  async getTestRequests(localRequests) {
    if (!USE_MOCK_API) return axiosClient.get('/lab/requests');
    return localRequests;
  },

  async createTestRequest(payload) {
    if (!USE_MOCK_API) return axiosClient.post('/lab/requests', payload);
    return payload;
  },

  async updateRequestStatus(requestId, status) {
    if (!USE_MOCK_API) return axiosClient.patch(`/lab/requests/${requestId}`, { status });
    return { requestId, status };
  },
};
