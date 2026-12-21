import axiosClient, { USE_MOCK_API } from '../api/axiosClient';

export const adminService = {
  async getDepartments(localDepartments) {
    if (!USE_MOCK_API) return axiosClient.get('/admin/departments');
    return localDepartments;
  },

  async getHospitals(localHospitals) {
    if (!USE_MOCK_API) return axiosClient.get('/super-admin/hospitals');
    return localHospitals;
  },

  async getHospitalAdmins() {
    if (!USE_MOCK_API) return axiosClient.get('/super-admin/admins');
    return { items: [] };
  },

  async getAuditLogs() {
    if (!USE_MOCK_API) return axiosClient.get('/super-admin/audit-logs');
    return { items: [] };
  },
};
