/**
 * Firebase Cloud Messaging HTTP v1 helpers for Edge Functions.
 * Expects FIREBASE_SERVICE_ACCOUNT_JSON (full service-account JSON string).
 */

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type FcmPayload = {
  title: string;
  body: string;
  data?: Record<string, string>;
  channelId?: string;
};

function encodeBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function pemToPkcs8(pem: string): ArrayBuffer {
  const body = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '');
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function signJwtRs256(
  header: Record<string, string>,
  claims: Record<string, string | number>,
  privateKeyPem: string
): Promise<string> {
  const enc = new TextEncoder();
  const head = encodeBase64Url(enc.encode(JSON.stringify(header)));
  const body = encodeBase64Url(enc.encode(JSON.stringify(claims)));
  const data = enc.encode(`${head}.${body}`);

  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToPkcs8(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, data);
  return `${head}.${body}.${encodeBase64Url(new Uint8Array(sig))}`;
}

export function loadServiceAccount(): ServiceAccount {
  const raw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (!raw) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not set');
  }
  const parsed = JSON.parse(raw) as ServiceAccount;
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is missing required fields');
  }
  return parsed;
}

let cachedToken: { value: string; exp: number } | null = null;

export async function getFcmAccessToken(
  account: ServiceAccount
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.exp > now + 60) {
    return cachedToken.value;
  }

  const assertion = await signJwtRs256(
    { alg: 'RS256', typ: 'JWT' },
    {
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    },
    account.private_key
  );

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  const json = await res.json();
  if (!res.ok || !json.access_token) {
    throw new Error(
      `Failed to mint FCM access token: ${JSON.stringify(json)}`
    );
  }

  cachedToken = {
    value: json.access_token as string,
    exp: now + Number(json.expires_in || 3600),
  };
  return cachedToken.value;
}

export async function sendFcmMessage(
  account: ServiceAccount,
  deviceToken: string,
  payload: FcmPayload
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const accessToken = await getFcmAccessToken(account);
  const channelId = payload.channelId || 'practice-reminders';

  const message = {
    message: {
      token: deviceToken,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: {
        type: 'practice_reminder',
        channelId,
        ...(payload.data || {}),
      },
      android: {
        priority: 'HIGH',
        notification: {
          channelId,
          sound: 'default',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
          },
        },
      },
    },
  };

  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    }
  );

  const body = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, body };
}

export function isExpoPushToken(token: string): boolean {
  return token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[');
}
