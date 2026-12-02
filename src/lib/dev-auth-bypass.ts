import type { Session, User } from '@supabase/supabase-js';

/**
 * TEMP: hardcode a signed-in user so the app opens without OAuth.
 * Set to false (or delete this file usage) before shipping.
 */
export const DEV_AUTH_BYPASS = true;

const meta = {
  iss: 'https://accounts.google.com',
  sub: '105788786136647111375',
  name: 'Hasan Murtaza',
  email: 'hasanmurtaza88@gmail.com',
  picture:
    'https://lh3.googleusercontent.com/a/ACg8ocLIyFE_fE8URvYVW3melTyzAUXLmDnJ_ovHTyOcUWA9ssq7iYzA=s96-c',
  full_name: 'Hasan Murtaza',
  avatar_url:
    'https://lh3.googleusercontent.com/a/ACg8ocLIyFE_fE8URvYVW3melTyzAUXLmDnJ_ovHTyOcUWA9ssq7iYzA=s96-c',
  provider_id: '105788786136647111375',
  email_verified: true,
  phone_verified: false,
};

export const DEV_HARDCODED_USER = {
  id: 'e8edbaa6-201b-49e3-99c5-95edf32cb7b1',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'hasanmurtaza88@gmail.com',
  email_confirmed_at: '2026-12-01T12:13:07.972821+00:00',
  phone: '',
  confirmed_at: '2026-12-01T12:13:07.972821+00:00',
  last_sign_in_at: '2026-12-01T16:35:51.16+00:00',
  app_metadata: {
    provider: 'google',
    providers: ['google'],
  },
  user_metadata: meta,
  identities: [
    {
      identity_id: 'e8edbaa6-201b-49e3-99c5-95edf32cb7b1',
      id: '105788786136647111375',
      user_id: 'e8edbaa6-201b-49e3-99c5-95edf32cb7b1',
      identity_data: meta,
      provider: 'google',
      last_sign_in_at: '2026-12-01T16:35:51.16+00:00',
      created_at: '2026-12-01T12:13:07.954409+00:00',
      updated_at: '2026-12-01T16:35:51.202003+00:00',
    },
  ],
  created_at: '2026-12-01T12:13:07.954409+00:00',
  updated_at: '2026-12-01T16:35:51.202003+00:00',
  is_anonymous: false,
} as User;

export const DEV_HARDCODED_SESSION = {
  access_token: 'dev-bypass-access-token',
  refresh_token: 'dev-bypass-refresh-token',
  expires_in: 60 * 60 * 24 * 365,
  expires_at: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365,
  token_type: 'bearer',
  user: DEV_HARDCODED_USER,
} as Session;
