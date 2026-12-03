import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { env, SUPABASE_CONFIG_HINT } from '@/config/env';
import type { Database } from '@/types/database';

export const supabaseUrl = env.supabaseUrl;
const supabaseAnonKey = env.supabaseAnonKey;

export const isSupabaseConfigured = env.isSupabaseConfigured;

type AuthStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

function isExpoGo(): boolean {
  return (
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient &&
    Constants.appOwnership === 'expo'
  );
}

function isSecureStoreKeystoreError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /encrypt|decrypt|keystore|keychain|ERR_DECRYPT|ERR_ENCRYPT|SecureStore/i.test(
    message
  );
}

async function safeSecureDelete(key: string) {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Corrupt / locked entries may still throw on delete.
  }
}

/**
 * Prefer SecureStore in native builds. If Android Keystore / iOS Keychain
 * cannot encrypt or decrypt (common after reinstall, Auto Backup, or Expo Go
 * keystore glitches), fall back to AsyncStorage so auth can continue.
 */
function createAuthStorage(): AuthStorage {
  if (Platform.OS === 'web') return AsyncStorage;

  // Expo Go shares a flaky device keystore; persist sessions in AsyncStorage.
  let preferSecureStore = !isExpoGo();

  return {
    async getItem(key: string) {
      if (preferSecureStore) {
        try {
          return await SecureStore.getItemAsync(key);
        } catch (error) {
          if (!isSecureStoreKeystoreError(error)) throw error;
          console.warn(
            '[supabase] SecureStore read failed; falling back to AsyncStorage',
            key
          );
          await safeSecureDelete(key);
          preferSecureStore = false;
        }
      }
      return AsyncStorage.getItem(key);
    },

    async setItem(key: string, value: string) {
      if (preferSecureStore) {
        try {
          await SecureStore.setItemAsync(key, value);
          return;
        } catch (error) {
          if (!isSecureStoreKeystoreError(error)) throw error;
          console.warn(
            '[supabase] SecureStore write failed; clearing and retrying once',
            key
          );
          await safeSecureDelete(key);
          try {
            await SecureStore.setItemAsync(key, value);
            return;
          } catch (retryError) {
            if (!isSecureStoreKeystoreError(retryError)) throw retryError;
            console.warn(
              '[supabase] SecureStore unavailable; using AsyncStorage for auth',
              key
            );
            preferSecureStore = false;
          }
        }
      }
      await AsyncStorage.setItem(key, value);
    },

    async removeItem(key: string) {
      if (preferSecureStore) {
        try {
          await SecureStore.deleteItemAsync(key);
        } catch (error) {
          if (!isSecureStoreKeystoreError(error)) throw error;
          preferSecureStore = false;
        }
      }
      try {
        await AsyncStorage.removeItem(key);
      } catch {
        // ignore
      }
      await safeSecureDelete(key);
    },
  };
}

const storage = createAuthStorage();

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
