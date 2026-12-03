/**
 * Upload Firebase Admin SDK JSON to EAS as FCM V1 credentials.
 * Usage: node scripts/upload-fcm-credentials.js
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const PROJECT_ROOT = path.join(__dirname, '..');
const APP_ID = '4659497c-cd45-498d-b17c-b19d45bcab5c';
const ACCOUNT_ID = '901d0179-b60c-4da3-aaf2-ec52e946a850';
const ANDROID_CREDENTIALS_ID = 'b7d9e8e2-e28e-4c1f-b049-4351c44835be';
const KEY_PATH = path.join(PROJECT_ROOT, 'sayitwell-firebase-adminsdk.json');

async function gql(session, query, variables) {
  const res = await fetch('https://api.expo.dev/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'expo-session': session,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(JSON.stringify(json.errors, null, 2));
  }
  return json.data;
}

async function main() {
  const statePath = path.join(os.homedir(), '.expo', 'state.json');
  const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  const session = state.auth?.sessionSecret;
  if (!session) throw new Error('Not logged in to EAS (missing ~/.expo/state.json session)');

  const keyJson = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));

  const created = await gql(
    session,
    `mutation CreateGsaKey($accountId: ID!, $googleServiceAccountKeyInput: GoogleServiceAccountKeyInput!) {
      googleServiceAccountKey {
        createGoogleServiceAccountKey(
          accountId: $accountId
          googleServiceAccountKeyInput: $googleServiceAccountKeyInput
        ) {
          id
          projectIdentifier
          clientEmail
          clientIdentifier
        }
      }
    }`,
    {
      accountId: ACCOUNT_ID,
      googleServiceAccountKeyInput: {
        jsonKey: keyJson,
      },
    }
  );

  const keyId = created.googleServiceAccountKey.createGoogleServiceAccountKey.id;
  console.log('Created Google Service Account Key:', keyId);

  const linked = await gql(
    session,
    `mutation LinkFcm($id: ID!, $googleServiceAccountKeyId: ID!) {
      androidAppCredentials {
        setGoogleServiceAccountKeyForFcmV1(
          id: $id
          googleServiceAccountKeyId: $googleServiceAccountKeyId
        ) {
          id
          applicationIdentifier
        }
      }
    }`,
    {
      id: ANDROID_CREDENTIALS_ID,
      googleServiceAccountKeyId: keyId,
    }
  );

  console.log('Linked FCM V1 key to Android credentials:', JSON.stringify(linked, null, 2));
  console.log('Done. Rebuild the Android app so google-services.json is baked in.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
