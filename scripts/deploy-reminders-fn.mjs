/**
 * Deploy send-practice-reminders using a Supabase dashboard/Management token.
 * Usage: node scripts/deploy-reminders-fn.mjs <token-file>
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const tokenFile = process.argv[2];
if (!tokenFile) {
  console.error('Usage: node scripts/deploy-reminders-fn.mjs <token-file>');
  process.exit(1);
}

const access = fs.readFileSync(tokenFile, 'utf8').trim();
const code = fs.readFileSync(
  path.join(root, 'supabase/functions/send-practice-reminders/index.ts'),
  'utf8'
);

const form = new FormData();
form.append(
  'metadata',
  JSON.stringify({
    name: 'send-practice-reminders',
    entrypoint_path: 'index.ts',
    verify_jwt: false,
  })
);
form.append('file', new Blob([code], { type: 'application/typescript' }), 'index.ts');

const res = await fetch(
  'https://api.supabase.com/v1/projects/wfomwyssaloclmlqdeee/functions/deploy?slug=send-practice-reminders',
  {
    method: 'POST',
    headers: { Authorization: `Bearer ${access}` },
    body: form,
  }
);

const text = await res.text();
console.log(res.status, text);
if (!res.ok) process.exit(1);
