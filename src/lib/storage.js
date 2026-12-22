import { supabase, isSupabaseConfigured } from './supabase';

// Send the selected File unchanged. A replacement gets its own path so the
// previous image is still available if the database write fails.
export async function uploadProductFile(file, bucketName) {
  if (!isSupabaseConfigured) throw new Error('Connect to Supabase before uploading.');
  const bucket = supabase.storage.from(bucketName);
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('');
  const path = id + '_' + file.name.replace(/[^a-zA-Z0-9.-]/g, '_').slice(-96);
  const { error } = await bucket.upload(path, file, { cacheControl: '3600', upsert: false });
  if (error) throw new Error('Could not upload ' + file.name + '. ' + error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}
