// @ts-nocheck
import React, {
  useState, useEffect, useMemo, useRef, useCallback, createContext, useContext,
} from 'react';
import { Alert, AppState } from 'react-native';
import { supabase } from '../lib/supabase';
import * as auth from '../services/auth';
import * as tutorsApi from '../services/tutors';
import * as bookingsApi from '../services/bookings';
import * as messagesApi from '../services/messages';
import { friendlyError } from '../services/errors';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const POLL_MS = 10000; // chat and bookings refresh this often while the app is open

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [takenSlots, setTakenSlots] = useState([]);
  const [messages, setMessages] = useState([]);

  const currentRef = useRef(null);
  const lastJson = useRef({});
const withTimeout = (promise, ms = 8000) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);

  // Only update state when the data really changed, so polling does not re-render every screen.
  const sync = (name, setter, value) => {
    const json = JSON.stringify(value);
    if (lastJson.current[name] === json) return;
    lastJson.current[name] = json;
    setter(value);
  };


  const clearState = useCallback(() => {
    currentRef.current = null;
    lastJson.current = {};
    setCurrentId(null);
    setUser(null);
    setAccounts([]);
    setTutors([]);
    setBookings([]);
    setTakenSlots([]);
    setMessages([]);
  }, []);

  // Loads everything this user is allowed to see. Row Level Security filters it on the server.
  const loadAll = useCallback(async (userId) => {
    currentRef.current = userId;
    const profile = await auth.fetchProfile(userId);
    if (!profile) {
      await auth.signOut();
      clearState();
      return null;
    }
    const [profiles, tutorList, bookingList, messageList, taken] = await Promise.all([
      auth.fetchProfiles(),
      tutorsApi.fetchTutors(),
      bookingsApi.fetchBookings(),
      messagesApi.fetchMessages(),
      profile.role === 'student' ? bookingsApi.fetchTakenSlots() : Promise.resolve([]),
    ]);
    if (currentRef.current !== userId) return null; // logged out or switched user while loading
    setCurrentId(userId);
    sync('user', setUser, profile);
    sync('accounts', setAccounts, profiles);
    sync('tutors', setTutors, tutorList);
    sync('bookings', setBookings, bookingList);
    sync('messages', setMessages, messageList);
    sync('taken', setTakenSlots, taken);
    return profile;
  }, [clearState]);

  const refresh = useCallback(async () => {
    if (!currentRef.current) return;
    try { await loadAll(currentRef.current); } catch (e) { console.warn('Refresh failed', e.message); }
  }, [loadAll]);

  // Restore the saved session when the app opens
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const session = await withTimeout (auth.getSession());
        if (session && alive) await withTimeout(loadAll(session.user.id));
      } catch (e) {
        console.warn('Could not restore session', e.message);
      } finally {
        if (alive) setReady(true);
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') clearState();
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [loadAll, clearState]);

  // Keep data fresh while someone is logged in
  useEffect(() => {
    if (!currentId) return undefined;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refresh();
    }, POLL_MS);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [currentId, refresh]);

  const approvedTutors = useMemo(() => tutors.filter((t) => t.status === 'approved'), [tutors]);
  const tutorProfile = useMemo(
    () => (user && user.role === 'tutor' ? tutors.find((t) => t.accountId === user.id) || null : null),
    [tutors, user]
  );
  const myBookings = useMemo(() => bookings.filter((b) => b.ownerId === currentId), [bookings, currentId]);

  // Runs a write, shows an alert if it failed (unless the screen shows the error itself), then reloads.
  const act = async (promise, { alertOnError = true } = {}) => {
    let res;
    try { res = await promise; } catch (e) { res = { ok: false, error: friendlyError(e) }; }
    if (!res.ok && alertOnError) Alert.alert('Could not save', res.error);
    await refresh();
    return res;
  };

  // ---------- auth ----------
  const login = async (email, password) => {
    try {
      const res = await auth.signIn(email, password);
      if (!res.ok) return res;
      const account = await loadAll(res.userId);
      if (!account) return { ok: false, error: 'Your account profile could not be found.' };
      return { ok: true, account };
    } catch (e) {
      return { ok: false, error: friendlyError(e) };
    }
  };

  const logout = () => {
    clearState();
    auth.signOut();
  };

  const signup = async (form) => {
    try { return await auth.signUpStudent(form); } catch (e) { return { ok: false, error: friendlyError(e) }; }
  };

  const registerTutor = async (form) => {
    try {
      const res = await auth.signUpTutor(form);
      if (!res.ok) return res;
      await loadAll(res.userId);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: friendlyError(e) };
    }
  };

  const updateProfile = async ({ name, gradeLevel, school }) => {
    if (!name.trim()) return { ok: false, error: 'Name cannot be empty.' };
    return act(auth.updateOwnProfile(currentId, {
      name: name.trim(), gradeLevel: (gradeLevel || '').trim(), school: (school || '').trim(),
    }), { alertOnError: false });
  };

  const deleteMyAccount = async (password) => {
    if (!user) return { ok: false, error: 'You are not logged in.' };
    if (user.role === 'admin') return { ok: false, error: 'The administrator account can’t be deleted.' };
    const res = await auth.deleteOwnAccount(user.email, password);
    if (res.ok) clearState();
    return res;
  };

  // ---------- bookings ----------
  const addBooking = (input) => act(bookingsApi.createBooking(input), { alertOnError: false });
  const setBookingStatus = (id, status) => act(bookingsApi.setBookingStatus(id, status));
  const cancelBooking = (id) => act(bookingsApi.cancelBooking(id));
  const markPaid = (id, paid) => act(bookingsApi.markPaid(id, paid));
  const payoutTutor = (tutorId) => act(bookingsApi.payoutTutor(tutorId));

  // ---------- tutors ----------
  const setTutorStatus = (tutorId, status) => act(tutorsApi.setTutorStatus(tutorId, status));
  const removeTutor = (tutorId) => act(tutorsApi.removeTutor(tutorId));
  const removeStudent = (id) => act(tutorsApi.removeStudent(id));

  const setAvailability = async (tutorId, dateKeys, slots) => {
    const tutor = tutors.find((t) => t.id === tutorId);
    if (!tutor) return { ok: false, error: 'Tutor not found.' };
    const availability = { ...(tutor.availability || {}), ...Object.fromEntries(dateKeys.map((k) => [k, slots])) };
    // show the change right away, then save it
    setTutors((prev) => prev.map((t) => (t.id === tutorId ? { ...t, availability } : t)));
    lastJson.current.tutors = null;
    return act(tutorsApi.saveAvailability(tutorId, availability));
  };

  // ---------- messages ----------
  const sendMessage = async (threadId, text) => {
    if (!text.trim() || !currentId) return { ok: false };
    const temp = { id: `tmp${Date.now()}`, threadId, senderId: currentId, text: text.trim(), ts: Date.now() };
    setMessages((prev) => [...prev, temp]);
    lastJson.current.messages = null;
    return act(messagesApi.sendMessage(threadId, currentId, text));
  };

  return (
    <AppContext.Provider value={{
      ready, user, currentId, accounts, tutors, approvedTutors, tutorProfile,
      bookings, myBookings, takenSlots, messages,
      login, logout, signup, registerTutor, updateProfile,
      addBooking, setBookingStatus, cancelBooking, markPaid, payoutTutor,
      setTutorStatus, setAvailability, removeStudent, removeTutor, deleteMyAccount, sendMessage,
    }}>
      {children}
    </AppContext.Provider>
  );
}
