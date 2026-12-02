import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { env, SUPABASE_CONFIG_HINT } from '@/config/env';
import type { Database } from '@/types/database';

export const supabaseUrl = env.supabaseUrl;
const supabaseAnonKey = env.supabaseAnonKey;

export const isSupabaseConfigured = env.isSupabaseConfigured;

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

const storage =
  Platform.OS === 'web'
    ? AsyncStorage
    : ExpoSecureStoreAdapter;

let client: SupabaseClient<Database> | null = null;

export function getSupabase(): SupabaseClient<Database> {
  if (!isSupabaseConfigured) {
    throw new Error(
      SUPABASE_CONFIG_HINT
    );
  }
  if (!client) {
    client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
        experimental: {
          appendPkceFlowIdToRedirects: true,
        },
      },
    });
  }
  return client;
}

/** Prefer this when UI must degrade gracefully without env keys. */
export function tryGetSupabase(): SupabaseClient<Database> | null {
  if (!isSupabaseConfigured) return null;
  try {
    return getSupabase();
  } catch {
    return null;
  }
}
