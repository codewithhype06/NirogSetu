import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const patientService = {
  async getPatients(localPatients) {
    if (!USE_MOCK_API) return axiosClient.get('/patients');
    return localPatients;
  },

  async updateProfile(patientId, updates) {
    if (!USE_MOCK_API) return axiosClient.patch(`/patients/${patientId}`, updates);
    return { id: patientId, ...updates };
  },

  async saveFamilyMember(member) {
    if (!USE_MOCK_API) return axiosClient.post('/patients/family', member);
    return member;
  },
};
