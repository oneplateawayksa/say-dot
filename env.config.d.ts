export type AppEnvironment = 'development' | 'production';

export type PublicEnv = {
  configVersion: 1;
  appEnv: AppEnvironment;
  scheme: string;
  androidPackage: string;
  iosBundleIdentifier: string;
  appName: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  googleWebClientId: string;
  googleIosClientId: string;
  googleIosUrlScheme: string;
  isSupabaseConfigured: boolean;
  isGoogleConfigured: boolean;
};

export function resolveAppEnvironment(
  flag: string | undefined,
  fallback: AppEnvironment
): AppEnvironment;

export function resolveFromMap(
  map: Record<string, string | undefined>,
  fallback: AppEnvironment
): PublicEnv;

export function resolveFromProcessEnv(fallback: AppEnvironment): PublicEnv;

export function isAllowedDeepLink(target: string): boolean;

export function reversedIosUrlScheme(clientId: string): string;
