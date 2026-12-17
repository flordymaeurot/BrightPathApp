// @ts-nocheck
import { supabase } from '../lib/supabase';
import { friendlyError } from './errors';

// A thread is "<studentId>:<tutorId>" in the screens
export const toMessage = (r) => ({
  id: r.id, threadId: `${r.student_id}:${r.tutor_id}`, senderId: r.sender_id,
  text: r.text, ts: new Date(r.created_at).getTime(),
});

export async function fetchMessages() {
  const { data, error } = await supabase.from('messages').select('*').order('created_at');
  if (error) throw error;
  return data.map(toMessage);
}

export async function sendMessage(threadId, senderId, text) {
  const [studentId, tutorId] = threadId.split(':');
  const { error } = await supabase.from('messages')
    .insert({ student_id: studentId, tutor_id: tutorId, sender_id: senderId, text: text.trim() });
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}
