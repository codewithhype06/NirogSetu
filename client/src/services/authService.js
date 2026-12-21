import axiosClient, { USE_MOCK_API } from '../api/axiosClient';
import { DEMO_ACCOUNTS } from '../mocks/mockDb';

export const authService = {
  async login({ role, email }) {
    if (!USE_MOCK_API) {
      return axiosClient.post('/auth/login', { role, email });
    }
    const matched =
      DEMO_ACCOUNTS.find((acc) => acc.role === role) ||
      DEMO_ACCOUNTS.find((acc) => acc.email.toLowerCase() === email.toLowerCase());
    if (!matched) {
      throw new Error('Demo account not found for selected role.');
    }
    return {
      user: { ...matched, email: email || matched.email },
      mode: 'demo-mock',
    };
  },

  async register(payload) {
    if (!USE_MOCK_API) {
      return axiosClient.post('/auth/register', payload);
    }
    return {
      user: {
        id: `USR-${Date.now()}`,
        role: payload.role,
        roleLabel:
          payload.role === 'doctor'
            ? 'Doctor'
            : payload.role === 'lab'
              ? 'Laboratory Staff'
              : 'Patient',
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        hospitalId: 'HOSP-01',
        entityId: payload.role === 'doctor' ? 'DOC-201' : payload.role === 'lab' ? 'LAB-301' : 'PAT-1001',
        subtitle: 'Newly Registered Demo Account',
      },
      mode: 'demo-mock',
    };
  },

  async requestPasswordReset(email) {
    if (!USE_MOCK_API) {
      return axiosClient.post('/auth/forgot-password', { email });
    }
    return {
      sent: true,
      message: `Demo reset link simulated for ${email}. No email server is connected in frontend-only mode.`,
    };
  },

  getDemoAccounts() {
    return DEMO_ACCOUNTS;
  },
};
