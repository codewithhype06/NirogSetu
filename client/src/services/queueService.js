import axiosClient, { USE_MOCK_API } from '../api/axiosClient';
import socketClient from '../api/socketClient';

export const queueService = {
  async getQueueForDoctor(appointments, doctorId, dateIso) {
    if (!USE_MOCK_API) return axiosClient.get(`/queue/doctor/${doctorId}`, { params: { date: dateIso } });
    return appointments
      .filter((a) => a.doctorId === doctorId && a.date === dateIso && a.status !== 'Cancelled')
      .sort((a, b) => a.tokenNumber.localeCompare(b.tokenNumber));
  },

  emitQueueUpdate(payload) {
    socketClient.emit('queue:updated', payload);
  },
};
