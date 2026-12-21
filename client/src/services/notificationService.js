import axiosClient, { USE_MOCK_API } from '../api/axiosClient';
import socketClient from '../api/socketClient';

export const notificationService = {
  async getNotifications(localNotifications) {
    if (!USE_MOCK_API) return axiosClient.get('/notifications');
    return localNotifications;
  },

  emitNotification(notification) {
    socketClient.emit('notification:new', notification);
  },
};
