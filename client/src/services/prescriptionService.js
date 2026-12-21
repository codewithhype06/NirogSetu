import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const prescriptionService = {
  async getPrescriptions(localPrescriptions) {
    if (!USE_MOCK_API) return axiosClient.get('/prescriptions');
    return localPrescriptions;
  },

  async createPrescription(payload) {
    if (!USE_MOCK_API) return axiosClient.post('/prescriptions', payload);
    return payload;
  },
};
