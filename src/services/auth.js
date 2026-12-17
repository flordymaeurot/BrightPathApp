// @ts-nocheck
import { supabase } from '../lib/supabase';
import { friendlyError } from './errors';

// Database row -> the account shape the screens use
export const toAccount = (row) => {
  if (!row) return null;
  const d = Array.isArray(row.student_details) ? row.student_details[0] : row.student_details;
  return {
    id: row.id, role: row.role, name: row.name, email: row.email,
    gradeLevel: d?.grade_level || '', school: d?.school || '',
  };
};

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false, error: friendlyError(error) };
  return { ok: true, userId: data.user.id };
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function signUpStudent(form) {
  const subjects = form.subjects.map((s) => (s === 'Others' ? form.otherSubject : s)).filter(Boolean);
  const { error } = await supabase.auth.signUp({
    email: form.email.trim(),
    password: form.password,
    options: {
      data: {
        role: 'student',
        name: `${form.firstName} ${form.lastName}`.trim(),
        first_name: form.firstName.trim(), middle_name: form.middleName.trim(), last_name: form.lastName.trim(),
        gender: form.gender, birthdate: form.birthdate.trim(),
        grade_level: form.gradeLevel.trim(), school: form.school.trim(),
        contact_number: form.contactNumber.trim(), address: form.address.trim(),
        mode: form.mode, schedule: form.schedule, sessions_per_week: form.sessionsPerWeek,
        subjects, other_subject: form.otherSubject,
        guardian_name: form.guardianName.trim(), guardian_relation: form.guardianRelation,
        guardian_contact: form.guardianContact.trim(), notes: form.notes,
      },
    },
  });
  if (error) return { ok: false, error: friendlyError(error) };
  // Signing up starts a session; the original flow sends the student to the login screen instead.
  await supabase.auth.signOut();
  return { ok: true, email: form.email.trim() };
}

export async function signUpTutor(form) {
  const expertise = form.topic.split(',').map((s) => s.trim()).filter(Boolean);
  const { data, error } = await supabase.auth.signUp({
    email: form.email.trim(),
    password: form.password,
    options: {
      data: {
        role: 'tutor', name: form.name.trim(), subject: form.subject, price: Number(form.price),
        about: form.about.trim(), expertise: expertise.length ? expertise : [form.subject],
      },
    },
  });
  if (error) return { ok: false, error: friendlyError(error) };
  if (!data.session) return { ok: false, error: 'Account created. Please log in.' };
  return { ok: true, userId: data.user.id };
}

export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles').select('*, student_details(grade_level, school)').eq('id', userId).maybeSingle();
  if (error) throw error;
  return toAccount(data);
}

// Everything the logged-in user is allowed to see (Row Level Security decides)
export async function fetchProfiles() {
  const { data, error } = await supabase.from('profiles').select('*, student_details(grade_level, school)');
  if (error) throw error;
  return data.map(toAccount);
}

export async function updateOwnProfile(userId, { name, gradeLevel, school }) {
  const { error } = await supabase.from('profiles').update({ name }).eq('id', userId);
  if (error) return { ok: false, error: friendlyError(error) };
  const { error: e2 } = await supabase
    .from('student_details').update({ grade_level: gradeLevel, school }).eq('id', userId);
  if (e2) return { ok: false, error: friendlyError(e2) };
  return { ok: true };
}

// Re-checks the password, then deletes the account on the server
export async function deleteOwnAccount(email, password) {
  const check = await supabase.auth.signInWithPassword({ email, password });
  if (check.error) return { ok: false, error: 'Incorrect password.' };
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { ok: false, error: friendlyError(error) };
  await supabase.auth.signOut();
  return { ok: true };
}
