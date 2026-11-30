export type AuthProvider = 'Apple' | 'Google' | 'Email';

export type AuthService = {
  signIn: (provider: AuthProvider) => Promise<{ ok: true; provider: AuthProvider }>;
  signOut: () => Promise<void>;
};

/** Local mock — no network. Swap for Supabase Auth when keys exist. */
export const localAuth: AuthService = {
  async signIn(provider) {
    return { ok: true, provider };
  },
  async signOut() {},
};

export const authService = localAuth;
