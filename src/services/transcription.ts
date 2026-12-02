import * as FileSystem from 'expo-file-system/legacy';

import { AppError, fromSupabaseError } from '@/lib/errors';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

export type TranscriptionResult = {
  raw: string;
  corrected: string;
  text: string;
};

export type TranscriptionService = {
  transcribeAudio: (audioUri: string) => Promise<TranscriptionResult>;
};

function mimeForUri(uri: string) {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.wav')) return { mimeType: 'audio/wav', fileName: 'take.wav' };
  if (lower.endsWith('.mp3')) return { mimeType: 'audio/mpeg', fileName: 'take.mp3' };
  if (lower.endsWith('.webm')) return { mimeType: 'audio/webm', fileName: 'take.webm' };
  return { mimeType: 'audio/mp4', fileName: 'take.m4a' };
}

export const openaiTranscription: TranscriptionService = {
  async transcribeAudio(audioUri) {
    if (!isSupabaseConfigured) {
      throw new AppError(
        'Supabase is not configured for transcription',
        'supabase_not_configured'
      );
    }

    const supabase = getSupabase();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new AppError('Sign in to transcribe audio', 'auth_required');
    }

    const { mimeType, fileName } = mimeForUri(audioUri);
    const audioBase64 = await FileSystem.readAsStringAsync(audioUri, {
      encoding: 'base64',
    });

    const { data, error } = await supabase.functions.invoke('transcribe-audio', {
      body: { audioBase64, mimeType, fileName },
    });

    const payload = data as
      | TranscriptionResult
      | { error?: string; text?: string; raw?: string; corrected?: string }
      | null;

    // Edge Functions often return a JSON `{ error }` body alongside invoke `error`.
    if (payload && typeof payload === 'object' && 'error' in payload && payload.error) {
      throw new AppError(String(payload.error), 'transcription_failed');
    }

    if (error) {
      throw fromSupabaseError(error, 'Could not transcribe that take');
    }

    if (!payload || typeof payload !== 'object') {
      throw new AppError('Empty transcription response', 'transcription_empty');
    }

    const raw = String(payload.raw || payload.text || '').trim();
    const corrected = String(payload.corrected || payload.text || raw).trim();
    if (!raw && !corrected) {
      throw new AppError('We couldn’t hear enough to transcribe', 'transcription_empty');
    }

    return {
      raw: raw || corrected,
      corrected: corrected || raw,
      text: corrected || raw,
    };
  },
};

export const transcriptionService = openaiTranscription;
