import axiosClient, { setAccessToken, USE_MOCK_API } from '../api/axiosClient';
import { DEMO_ACCOUNTS } from '../mocks/mockDb';
import { normalizeUser } from '../utils/roles';

export const authService = {
  async login({ role, email, password }) {
    if (!USE_MOCK_API) {
      const res = await axiosClient.post('/auth/login', { email, password });
      setAccessToken(res.accessToken);
      return {
        user: normalizeUser(res.user),
        accessToken: res.accessToken,
        mode: 'live',
      };
    }
    const matched =
      DEMO_ACCOUNTS.find((acc) => acc.role === role) ||
      DEMO_ACCOUNTS.find((acc) => acc.email.toLowerCase() === email.toLowerCase());
    if (!matched) {
      throw new Error('Demo account not found for selected role.');
    }
    return {
      user: normalizeUser({ ...matched, email: email || matched.email }),
      mode: 'demo-mock',
    };
  },

  async register(payload) {
    if (!USE_MOCK_API) {
      const body = {
        name: payload.name,
        email: payload.email,
        password: payload.password,
        ...(payload.phone ? { phone: payload.phone } : {}),
        ...(payload.dateOfBirth ? { dateOfBirth: payload.dateOfBirth } : {}),
        ...(payload.gender ? { gender: payload.gender } : {}),
      };
      const res = await axiosClient.post('/auth/register', body);
      setAccessToken(res.accessToken);
      return {
        user: normalizeUser({ ...res.user, profileId: res.profile?._id }),
        profile: res.profile,
        accessToken: res.accessToken,
        mode: 'live',
      };
    }
    return {
      user: normalizeUser({
        id: `USR-${Date.now()}`,
        role: payload.role,
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        hospitalId: 'HOSP-01',
        entityId:
          payload.role === 'doctor' ? 'DOC-201' : payload.role === 'lab' ? 'LAB-301' : 'PAT-1001',
        subtitle: 'Newly Registered Demo Account',
      }),
      mode: 'demo-mock',
    };
  },

  async getMe() {
    const res = await axiosClient.get('/auth/me');
    return normalizeUser(res.user);
  },

  async logout() {
    if (!USE_MOCK_API) {
      try {
        await axiosClient.post('/auth/logout');
      } catch {
        // Always clear local token even if server session already expired
      } finally {
        setAccessToken(null);
      }
      return;
    }
    setAccessToken(null);
  },

  async requestPasswordReset(email) {
    if (!USE_MOCK_API) {
      return {
        sent: false,
        message: `Password reset email delivery is not configured on this local server. Contact your hospital administrator to reset credentials for ${email}.`,
      };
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
