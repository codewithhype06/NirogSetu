import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAccessToken, onUnauthorized, setAccessToken, USE_MOCK_API } from '../api/axiosClient';
import { authService } from '../services/authService';
import { normalizeUser } from '../utils/roles';

const AuthContext = createContext(null);
const SESSION_KEY = 'nirogsetu_demo_session';

function loadInitialDemoSession() {
  if (!USE_MOCK_API) return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? normalizeUser(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadInitialDemoSession);
  const [authLoading, setAuthLoading] = useState(!USE_MOCK_API && Boolean(getAccessToken()));

  const persistDemoUser = (nextUser) => {
    setUser(nextUser);
    if (!USE_MOCK_API) return;
    try {
      if (nextUser) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextUser));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (USE_MOCK_API) return undefined;
    onUnauthorized(() => {
      clearSession();
    });

    const token = getAccessToken();
    if (!token) {
      setAuthLoading(false);
      return undefined;
    }

    let cancelled = false;
    authService
      .getMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = async ({ role, email, password }) => {
    const response = await authService.login({ role, email, password });
    persistDemoUser(response.user);
    return response.user;
  };

  const register = async (payload) => {
    const response = await authService.register(payload);
    persistDemoUser(response.user);
    return response.user;
  };

  const logout = async () => {
    await authService.logout();
    clearSession();
  };

  const updateSessionUser = (updates) => {
    if (!user) return;
    persistDemoUser({ ...user, ...updates });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        isLiveMode: !USE_MOCK_API,
        login,
        register,
        logout,
        updateSessionUser,
        demoAccounts: authService.getDemoAccounts(),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
