import * as FileSystem from 'expo-file-system/legacy';

import { fromSupabaseError } from '@/lib/errors';
import { getSupabase } from '@/lib/supabase';

const TAKE_AUDIO_BUCKET = 'take-audio';
const REPORT_BUCKET = 'report-attachments';
const AVATAR_BUCKET = 'avatars';

function extensionForUri(uri: string): string {
  const lower = uri.toLowerCase().split('?')[0];
  if (lower.endsWith('.wav')) return 'wav';
  if (lower.endsWith('.mp3')) return 'mp3';
  if (lower.endsWith('.webm')) return 'webm';
  if (lower.endsWith('.png')) return 'png';
  if (lower.endsWith('.webp')) return 'webp';
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'jpg';
  return 'm4a';
}

function mimeForExtension(ext: string): string {
  switch (ext) {
    case 'wav':
      return 'audio/wav';
    case 'mp3':
      return 'audio/mpeg';
    case 'webm':
      return 'audio/webm';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'pdf':
      return 'application/pdf';
    case 'jpg':
      return 'image/jpeg';
    default:
      return 'audio/mp4';
  }
}

/** Local file URIs are never valid Storage object keys. */
export function isLocalMediaUri(path: string | null | undefined): boolean {
  if (!path) return false;
  return (
    path.startsWith('file:') ||
    path.startsWith('content:') ||
    path.startsWith('ph://') ||
    path.startsWith('assets-library:') ||
    path.startsWith('/')
  );
}

export function isStorageObjectPath(path: string | null | undefined): boolean {
  return !!path && !isLocalMediaUri(path);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  const bytes: number[] = [];
  for (let i = 0; i < len; i += 4) {
    const enc1 = chars.indexOf(clean.charAt(i));
    const enc2 = chars.indexOf(clean.charAt(i + 1));
    const enc3 = chars.indexOf(clean.charAt(i + 2));
    const enc4 = chars.indexOf(clean.charAt(i + 3));
    const bits = (enc1 << 18) | (enc2 << 12) | ((enc3 & 63) << 6) | (enc4 & 63);
    bytes.push((bits >> 16) & 255);
    if (enc3 !== -1 && clean.charAt(i + 2) !== '=') bytes.push((bits >> 8) & 255);
    if (enc4 !== -1 && clean.charAt(i + 3) !== '=') bytes.push(bits & 255);
  }
  return Uint8Array.from(bytes).buffer;
}

async function uploadLocalFile(
  bucket: string,
  objectPath: string,
  localUri: string
): Promise<string> {
  const ext = extensionForUri(localUri);
  const contentType = mimeForExtension(ext);
  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: 'base64',
  });
  const body = base64ToArrayBuffer(base64);

  const { error } = await getSupabase()
    .storage.from(bucket)
    .upload(objectPath, body, {
      contentType,
      upsert: true,
    });

  if (error) throw fromSupabaseError(error, 'Could not upload media');
  return objectPath;
}

export async function uploadTakeAudio(
  userId: string,
  takeId: string,
  localUri: string
): Promise<string> {
  const ext = extensionForUri(localUri);
  const objectPath = `${userId}/${takeId}.${ext}`;
  return uploadLocalFile(TAKE_AUDIO_BUCKET, objectPath, localUri);
}

export async function uploadReportAttachment(
  userId: string,
  localUri: string
): Promise<string> {
  const ext = extensionForUri(localUri);
  const objectPath = `${userId}/${Date.now()}.${ext}`;
  return uploadLocalFile(REPORT_BUCKET, objectPath, localUri);
}

export async function uploadAvatar(
  userId: string,
  localUri: string
): Promise<string> {
  const ext = extensionForUri(localUri);
  const objectPath = `${userId}/avatar.${ext}`;
  await uploadLocalFile(AVATAR_BUCKET, objectPath, localUri);
  const { data } = getSupabase().storage.from(AVATAR_BUCKET).getPublicUrl(objectPath);
  return data.publicUrl;
}

export async function createSignedMediaUrl(
  bucket: 'take-audio' | 'report-attachments',
  objectPath: string,
  expiresIn = 3600
): Promise<string | null> {
  if (!isStorageObjectPath(objectPath)) return null;
  const { data, error } = await getSupabase()
    .storage.from(bucket)
    .createSignedUrl(objectPath, expiresIn);
  if (error) {
    console.warn('[media] signed url', error.message);
    return null;
  }
  return data.signedUrl;
}

export async function deleteStorageObjects(
  bucket: 'take-audio' | 'report-attachments' | 'avatars',
  paths: string[]
): Promise<void> {
  const remote = paths.filter(isStorageObjectPath);
  if (!remote.length) return;
  for (let i = 0; i < remote.length; i += 100) {
    const chunk = remote.slice(i, i + 100);
    const { error } = await getSupabase().storage.from(bucket).remove(chunk);
    if (error) {
      console.warn('[media] delete', bucket, error.message);
    }
  }
}
