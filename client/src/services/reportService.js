import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const reportService = {
  async getReports(localReports) {
    if (!USE_MOCK_API) return axiosClient.get('/reports');
    return localReports;
  },

  async uploadReport(payload) {
    if (!USE_MOCK_API) return axiosClient.post('/reports', payload);
    return payload;
  },
};
