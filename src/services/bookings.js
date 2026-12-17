// @ts-nocheck
import { supabase } from '../lib/supabase';
import { friendlyError } from './errors';

export const toBooking = (r) => ({
  id: r.id, ownerId: r.owner_id, studentName: r.student_name, tutorId: r.tutor_id, tutorName: r.tutor_name,
  price: r.price, date: r.date, time: r.time, status: r.status, paid: r.paid, paidOut: r.paid_out,
});

export async function fetchBookings() {
  const { data, error } = await supabase.from('bookings').select('*').order('date').order('created_at');
  if (error) throw error;
  return data.map(toBooking);
}

// Slots other students already took (no names), so the calendar can mark them as booked
export async function fetchTakenSlots() {
  const { data, error } = await supabase.rpc('get_taken_slots');
  if (error) throw error;
  return data.map((r) => ({ tutorId: r.tutor_id, date: r.slot_date, time: r.slot_time }));
}

const run = async (promise) => {
  const { error } = await promise;
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
};

export const createBooking = ({ tutorId, date, time }) =>
  run(supabase.rpc('create_booking', { p_tutor: tutorId, p_date: date, p_time: time }));
export const setBookingStatus = (id, status) =>
  run(supabase.rpc('set_booking_status', { p_id: id, p_status: status }));
export const cancelBooking = (id) => run(supabase.from('bookings').delete().eq('id', id));
export const markPaid = (id, paid) => run(supabase.rpc('admin_mark_paid', { p_id: id, p_paid: paid }));
export const payoutTutor = (tutorId) => run(supabase.rpc('admin_payout_tutor', { p_tutor: tutorId }));
