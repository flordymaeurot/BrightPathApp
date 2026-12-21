import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchAccount, getCurrentSession, onAuthChange, signIn, signOut, updateProfile as saveProfile,
} from '../services/authService';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  // `user` is the profile of whoever is logged in: { id, role, name, email, gradeLevel, school }
  const [user, setUser] = useState(null);
  // true until we know whether someone is already logged in
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (session) => {
    if (!session) {
      setUser(null);
      return;
    }
    const res = await fetchAccount(session.user.id);
    if (res.ok && res.data) {
      // the email always comes from the login itself
      setUser({ ...res.data, email: session.user.email });
    }
  }, []);

  useEffect(() => {
    let active = true;

    // 1) someone may already be logged in from last time (the session is saved on the phone)
    (async () => {
      const res = await getCurrentSession();
      if (!active) return;
      await loadProfile(res.ok ? res.data : null);
      if (active) setLoading(false);
    })();

    // 2) react to logging in and out. Supabase asks us not to call it directly inside
    //    this callback, so the work is deferred with setTimeout.
    const unsubscribe = onAuthChange((session) => {
      setTimeout(() => { if (active) loadProfile(session); }, 0);
    });

    return () => { active = false; unsubscribe(); };
  }, [loadProfile]);

  // Returns { ok, data } where data is the profile, so the screen can pick the right dashboard.
  const login = async (email, password) => {
    const res = await signIn(email, password);
    if (!res.ok) return res;
    const account = await fetchAccount(res.data.id);
    if (!account.ok) return account;
    if (!account.data) return { ok: false, error: 'Your profile could not be found. Please contact the administrator.' };
    const profile = { ...account.data, email: res.data.email };
    setUser(profile);
    return { ok: true, data: profile };
  };

  const logout = async () => {
    await signOut();
    setUser(null);
  };

  const updateProfile = async ({ name, gradeLevel, school }) => {
    if (!name.trim()) return { ok: false, error: 'Name cannot be empty.' };
    const res = await saveProfile(user.id, { name, gradeLevel, school });
    if (!res.ok) return res;
    setUser({ ...user, name: name.trim(), gradeLevel: gradeLevel.trim(), school: school.trim() });
    return { ok: true };
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}