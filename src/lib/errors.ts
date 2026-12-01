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
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string') return err;
  return fallback;
}

export function fromSupabaseError(err: { message?: string; code?: string } | null, fallback: string) {
  return new AppError(err?.message || fallback, err?.code || 'supabase_error', err);
}
