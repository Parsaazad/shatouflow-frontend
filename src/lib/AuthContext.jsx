import React, { createContext, useState, useContext, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const AuthContext = createContext();

const GENERIC_AUTH_ERRORS = new Set([
  "پاسخ نامعتبر از سرور",
  "ورود ناموفق بود.",
  "Unauthorized",
]);

function loginErrorMessage(err) {
  const msg = String(err?.message || "").trim();
  if (!msg || GENERIC_AUTH_ERRORS.has(msg)) {
    return "ایمیل یا رمز عبور واردشده صحیح نیست.";
  }
  return msg;
}

function registerErrorMessage(res) {
  if (res?.data && res.data.error == null && res.data.ok !== false && (res.ok || res.status === 200)) {
    return "";
  }
  const raw = res?.data?.error || (typeof res?.data?.detail === "string" ? res.data.detail : "") || "";
  if (!raw || GENERIC_AUTH_ERRORS.has(raw)) {
    return "ثبت‌نام ناموفق بود. اطلاعات واردشده را بررسی کنید.";
  }
  return raw;
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      const employee = await base44.auth.me();
      if (!employee || employee.status === 'suspended' || employee.is_active === false) {
        await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
        setUser(null);
        setIsAuthenticated(false);
      } else {
        setUser(employee);
        setIsAuthenticated(true);
      }
    } catch {
      setUser(null);
      setIsAuthenticated(false);
    }
    setIsLoadingAuth(false);
  };

  const login = async (email, password) => {
    try {
      const employee = await base44.auth.login(email, password);
      setUser(employee);
      setIsAuthenticated(true);
      setAuthError(null);
      return employee;
    } catch (err) {
      throw new Error(loginErrorMessage(err));
    }
  };

  const register = async (payload) => {
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const res = await base44.functions.invoke("employeeAuth", { action: "register", ...payload }, { timeout: 45000 });
      const message = registerErrorMessage(res);
      if (!message) return res.data;
      lastError = new Error(message);
      const retryable = res.status === 0 || res.status >= 500;
      if (!retryable) throw lastError;
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    throw lastError;
  };

  const logout = async (shouldRedirect = true) => {
    await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
    setIsAuthenticated(false);
    if (shouldRedirect) window.location.href = '/login';
  };

  const navigateToLogin = () => {
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings: false,
      authError,
      appPublicSettings: null,
      authChecked: true,
      logout,
      navigateToLogin,
      login,
      register,
      checkUserAuth: checkSession,
      checkAppState: checkSession,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
