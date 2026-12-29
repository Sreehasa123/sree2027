import { supabase } from './supabase';

const BUCKET = 'private-media';

export async function uploadPrivateMedia(
  userId: string,
  folder: string,
  file: File
): Promise<{ path: string | null; error: string | null }> {
  if (!supabase) {
    return { path: null, error: 'Supabase is not configured.' };
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const objectPath = `${userId}/${folder}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage.from(BUCKET).upload(objectPath, file, {
    upsert: false,
    contentType: file.type || 'application/octet-stream',
  });

  if (error) {
    return { path: null, error: error.message };
  }
  return { path: objectPath, error: null };
}

export async function getSignedMediaUrl(path: string, expiresInSeconds = 3600): Promise<string | null> {
  if (!supabase || !path) return null;
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error) return null;
  return data.signedUrl;
}
