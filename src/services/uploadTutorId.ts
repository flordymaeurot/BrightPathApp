import { supabase } from '../lib/supabase';

export async function uploadTutorId(uri: string) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error('You are not logged in.');

  const userId = userData.user.id;
  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();
  const path = `${userId}/tutor-id-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from('tutor-ids')
    .upload(path, arrayBuffer, { contentType: 'image/jpeg', upsert: true });

  if (error) throw error;
  return path;
}