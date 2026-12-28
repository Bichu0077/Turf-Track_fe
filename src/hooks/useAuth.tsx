import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AuthState, AuthUser, clearAuth, loadAuth, saveAuth, apiRequest, ApiError } from '@/lib/auth';

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  verifyRegistration: (transactionId: string, code: string) => Promise<void>;
  resendRegistrationOtp: (transactionId: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<{ transactionId: string; email: string }>;
  verifyForgotPasswordOtp: (transactionId: string, code: string) => Promise<{ resetToken: string; email: string }>;
  resetPassword: (resetToken: string, newPassword: string) => Promise<void>;
  resendForgotPasswordOtp: (transactionId: string) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {

  // Only store token in localStorage, always fetch user from backend
  const [state, setState] = useState<AuthState>(() => {
    const { token } = loadAuth();
    return { user: null, token };
  });
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    (async () => {
      // one-time migration: clear legacy mock bookings and user stub
      try {
        if (!localStorage.getItem('tms_migration_clear_1')) {
          localStorage.removeItem('bookings');
          localStorage.removeItem('user');
          localStorage.setItem('tms_migration_clear_1', '1');
        }
      } catch {
        // storage is unavailable, so there is nothing to clear
      }

      // Always fetch user from backend if token exists
      if (state.token) {
        try {
          const data = await apiRequest<{ user: AuthUser }>('/api/auth/me', {}, state.token);
          setState((s) => ({ ...s, user: data.user }));
        } catch (err) {
          // Only a rejected token signs the user out, not a network or server problem
          if (err instanceof ApiError && err.status === 401) {
            setState({ user: null, token: null });
            clearAuth();
          } else {
            console.error('[Auth] Could not load the user:', err);
          }
        }
      }
      setInitialized(true);
    })();
  }, [state.token]);

  // Only store token in localStorage
  useEffect(() => { saveAuth({ token: state.token, user: null }); }, [state.token]);

  async function login(email: string, password: string) {
    const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setState({ token: data.token, user: null }); // user will be fetched by effect
  }

  async function verifyRegistration(transactionId: string, code: string) {
    const data = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register/verify', {
      method: 'POST',
      body: JSON.stringify({ transactionId, code })
    });
    setState({ token: data.token, user: null }); // user will be fetched by effect
  }

  async function resendRegistrationOtp(transactionId: string) {
    await apiRequest<{ expiresInSeconds: number }>('/api/auth/register/resend', {
      method: 'POST',
      body: JSON.stringify({ transactionId })
    });
  }

  async function forgotPassword(email: string) {
    const data = await apiRequest<{ transactionId: string; email: string; expiresInSeconds: number }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
    return { transactionId: data.transactionId, email: data.email };
  }

  async function verifyForgotPasswordOtp(transactionId: string, code: string) {
    const data = await apiRequest<{ resetToken: string; email: string; expiresInSeconds: number }>('/api/auth/forgot-password/verify', {
      method: 'POST',
      body: JSON.stringify({ transactionId, code })
    });
    return { resetToken: data.resetToken, email: data.email };
  }

  async function resetPassword(resetToken: string, newPassword: string) {
    await apiRequest<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ resetToken, newPassword })
    });
  }

  async function resendForgotPasswordOtp(transactionId: string) {
    await apiRequest<{ expiresInSeconds: number }>('/api/auth/forgot-password/resend', {
      method: 'POST',
      body: JSON.stringify({ transactionId })
    });
  }

  function logout() {
    setState({ token: null, user: null });
    clearAuth();
  }

  async function refreshMe() {
    if (!state.token) return;
    const data = await apiRequest<{ user: AuthUser }>('/api/auth/me');
    setState((s) => ({ ...s, user: data.user }));
  }

  // The functions only depend on state, and are recreated with it
  const value = useMemo<AuthContextValue>(() => ({ 
    ...state, 
    login, 
    verifyRegistration, 
    resendRegistrationOtp, 
    forgotPassword,
    verifyForgotPasswordOtp,
    resetPassword,
    resendForgotPasswordOtp,
    logout, 
    refreshMe 
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [state]);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}


