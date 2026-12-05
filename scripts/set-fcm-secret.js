/**
 * Set FIREBASE_SERVICE_ACCOUNT_JSON on the linked Supabase project.
 * Usage: node scripts/set-fcm-secret.js
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const KEY_PATH = path.join(PROJECT_ROOT, 'sayitwell-firebase-adminsdk.json');

function main() {
  if (!fs.existsSync(KEY_PATH)) {
    throw new Error(
      `Missing ${KEY_PATH}. Download the Firebase Admin SDK private key first.`
    );
  }

  const keyJson = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
  const required = ['project_id', 'client_email', 'private_key'];
  for (const field of required) {
    if (!keyJson[field]) {
      throw new Error(`Service account JSON is missing "${field}"`);
    }
  }

  const value = JSON.stringify(keyJson);
  const passYes = process.argv.includes('--yes');
  const args = ['supabase', 'secrets', 'set', `FIREBASE_SERVICE_ACCOUNT_JSON=${value}`];
  if (passYes) args.push('--yes');

  const result = spawnSync('npx', args, {
    cwd: PROJECT_ROOT,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }

  console.log('Set FIREBASE_SERVICE_ACCOUNT_JSON on the linked Supabase project.');
  console.log('Redeploy: npx supabase functions deploy send-practice-reminders --no-verify-jwt');
}

main();
