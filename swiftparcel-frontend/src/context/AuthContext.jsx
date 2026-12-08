import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(
    () => JSON.parse(localStorage.getItem('swiftparcel_customer') || 'null')
  );
  const [token, setToken] = useState(
    () => localStorage.getItem('swiftparcel_token') || null
  );
  const [role, setRole] = useState(
    () => localStorage.getItem('swiftparcel_role') || null
  );

  function login({ customer: c, token: t, role: r }) {
    setCustomer(c);
    setToken(t);
    setRole(r);
    localStorage.setItem('swiftparcel_customer', JSON.stringify(c));
    localStorage.setItem('swiftparcel_token', t);
    localStorage.setItem('swiftparcel_role', r);
  }

  function logout() {
    setCustomer(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('swiftparcel_customer');
    localStorage.removeItem('swiftparcel_token');
    localStorage.removeItem('swiftparcel_role');
  }

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
