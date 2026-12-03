export class AppError extends Error {
  code: string;
  cause?: unknown;

  constructor(message: string, code = 'app_error', cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

export function toUserMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof AppError) return err.message;

  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : '';

  if (/SecureStore|Keystore|keychain|encrypt the value|decrypt the value/i.test(raw)) {
    return 'Could not save your sign-in on this device. Close the app fully and try again, or clear Expo Go storage for Say It Well.';
  }

  if (raw) return raw;
  return fallback;
}

export function fromSupabaseError(err: { message?: string; code?: string } | null, fallback: string) {
  return new AppError(err?.message || fallback, err?.code || 'supabase_error', err);
}
