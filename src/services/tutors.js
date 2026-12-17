// @ts-nocheck
import { supabase } from '../lib/supabase';
import { friendlyError } from './errors';

export const toTutor = (r) => ({
  id: r.id, accountId: r.account_id, name: r.name, subject: r.subject, topic: r.topic,
  rating: r.rating, reviews: r.reviews, price: r.price, emoji: r.emoji, status: r.status,
  about: r.about || '', expertise: r.expertise || [], availability: r.availability || {},
});

export async function fetchTutors() {
  const { data, error } = await supabase.from('tutors').select('*').order('created_at');
  if (error) throw error;
  return data.map(toTutor);
}

export async function saveAvailability(tutorId, availability) {
  const { error } = await supabase.from('tutors').update({ availability }).eq('id', tutorId);
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}

export async function setTutorStatus(tutorId, status) {
  const { error } = await supabase.rpc('admin_set_tutor_status', { p_tutor: tutorId, p_status: status });
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}

export async function removeTutor(tutorId) {
  const { error } = await supabase.rpc('admin_remove_tutor', { p_tutor: tutorId });
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}

export async function removeStudent(studentId) {
  const { error } = await supabase.rpc('admin_remove_student', { p_id: studentId });
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}
