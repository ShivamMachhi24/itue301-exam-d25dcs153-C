import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'medislot-auth';
const EMPTY = { user: null, token: null, role: null };

const loadSession = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || EMPTY;
  } catch {
    return EMPTY;
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSession); // survives a page refresh

  const login = ({ user, token }) => {
    const next = { user, token, role: user.role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  };

  const updateUser = (user) => {
    setAuth((prev) => {
      const next = { ...prev, user };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(EMPTY);
  };

  return <AuthContext.Provider value={{ ...auth, login, updateUser, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
