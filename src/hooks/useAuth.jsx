import React, { createContext, useContext, useState, useEffect } from 'react';
import { Database } from '../db/database';
import { verifyPassword } from '../utils/crypto';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session in localStorage
    const storedUser = localStorage.getItem('auth_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const dbUser = await Database.getUserByEmail(email);
    if (!dbUser) throw new Error("User not found");
    
    const isValid = await verifyPassword(password, dbUser.passwordHash);
    if (!isValid) throw new Error("Invalid password");
    
    const userData = { id: dbUser.id, email: dbUser.email };
    setUser(userData);
    localStorage.setItem('auth_user', JSON.stringify(userData));
    return userData;
  };

  const signup = async (email, passwordHash) => {
    const existing = await Database.getUserByEmail(email);
    if (existing) throw new Error("User already exists");
    
    const userId = await Database.addUser({ email, passwordHash });
    const userData = { id: userId, email };
    setUser(userData);
    localStorage.setItem('auth_user', JSON.stringify(userData));
    return userData;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('auth_user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
