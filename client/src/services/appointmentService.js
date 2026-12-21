import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const appointmentService = {
  async getAppointments(localAppointments) {
    if (!USE_MOCK_API) return axiosClient.get('/appointments');
    return localAppointments;
  },

  async bookAppointment(payload) {
    if (!USE_MOCK_API) return axiosClient.post('/appointments', payload);
    return payload;
  },

  async updateStatus(appointmentId, status) {
    if (!USE_MOCK_API) return axiosClient.patch(`/appointments/${appointmentId}/status`, { status });
    return { appointmentId, status };
  },
};
