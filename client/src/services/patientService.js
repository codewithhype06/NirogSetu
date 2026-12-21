import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const patientService = {
  async getPatients(localPatients) {
    if (!USE_MOCK_API) return axiosClient.get('/patients');
    return localPatients;
  },

  async getMe() {
    if (!USE_MOCK_API) return axiosClient.get('/patients/me');
    return null;
  },

  async updateProfile(patientId, updates) {
    if (!USE_MOCK_API) return axiosClient.patch(`/patients/${patientId}`, updates);
    return { id: patientId, ...updates };
  },

  async saveFamilyMember(member) {
    if (!USE_MOCK_API) return axiosClient.post('/patients/me/family', member);
    return member;
  },
};
