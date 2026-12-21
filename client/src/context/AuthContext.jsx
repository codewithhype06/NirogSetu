import { createContext, useContext, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);
const SESSION_KEY = 'nirogsetu_demo_session';

function loadInitialSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadInitialSession);

  const persistUser = (nextUser) => {
    setUser(nextUser);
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

  const login = async ({ role, email }) => {
    const response = await authService.login({ role, email });
    persistUser(response.user);
    return response.user;
  };

  const register = async (payload) => {
    const response = await authService.register(payload);
    persistUser(response.user);
    return response.user;
  };

  const logout = () => {
    persistUser(null);
  };

  const updateSessionUser = (updates) => {
    if (!user) return;
    persistUser({ ...user, ...updates });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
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
