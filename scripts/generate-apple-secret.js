/**
 * Generate the Apple OAuth client secret JWT for Supabase Auth.
 *
 * The .p8 private key never leaves your machine. Paste the printed JWT into
 * Supabase → Authentication → Providers → Apple → Secret Key (for OAuth).
 *
 * Required every ~6 months (Apple max JWT lifetime is 180 days).
 *
 * Usage:
 *   node scripts/generate-apple-secret.js \
 *     --team-id YOUR_TEAM_ID \
 *     --services-id com.sayitwell.app.web \
 *     --key-path "../AuthKey_Z7M39CQTYP.p8"
 *
 * Or set APPLE_TEAM_ID, APPLE_SERVICES_ID, APPLE_KEY_ID, APPLE_KEY_PATH.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function argValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= process.argv.length) return '';
  return String(process.argv[idx + 1]).trim();
}

function base64url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function keyIdFromPath(filePath) {
  const match = path.basename(filePath).match(/^AuthKey_([A-Z0-9]+)\.p8$/i);
  return match ? match[1] : '';
}

function main() {
  const keyPath = path.resolve(
    argValue('--key-path') ||
      process.env.APPLE_KEY_PATH ||
      path.join(__dirname, '..', '..', 'AuthKey_Z7M39CQTYP.p8')
  );
  const teamId = argValue('--team-id') || process.env.APPLE_TEAM_ID || '';
  const servicesId =
    argValue('--services-id') || process.env.APPLE_SERVICES_ID || '';
  const keyId =
    argValue('--key-id') ||
    process.env.APPLE_KEY_ID ||
    keyIdFromPath(keyPath);

  if (!teamId || !servicesId || !keyId) {
    console.error(`Missing required values.

Need:
  --team-id       Apple Developer Team ID (10 chars, top-right of developer.apple.com)
  --services-id   Services ID (Identifiers → Services IDs), e.g. com.sayitwell.app.web
  --key-path      Path to AuthKey_XXXXXXXXXX.p8 (Key ID inferred from filename)

Example:
  node scripts/generate-apple-secret.js --team-id AB12CD34EF --services-id com.sayitwell.app.web --key-path "../AuthKey_Z7M39CQTYP.p8"
`);
    process.exit(1);
  }

  if (!fs.existsSync(keyPath)) {
    console.error(`Key file not found: ${keyPath}`);
    process.exit(1);
  }

  const pem = fs.readFileSync(keyPath, 'utf8');
  if (!/BEGIN PRIVATE KEY/.test(pem)) {
    console.error('File does not look like a PKCS8 .p8 private key.');
    process.exit(1);
  }

  const privateKey = crypto.createPrivateKey(pem);
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 180 * 24 * 60 * 60; // Apple max ~6 months

  const header = base64url(JSON.stringify({ alg: 'ES256', kid: keyId }));
  const payload = base64url(
    JSON.stringify({
      iss: teamId,
      sub: servicesId,
      iat,
      exp,
      aud: 'https://appleid.apple.com',
    })
  );
  const signingInput = `${header}.${payload}`;
  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  const jwt = `${signingInput}.${base64url(signature)}`;

  console.log('Apple client secret JWT (paste into Supabase Secret Key):\n');
  console.log(jwt);
  console.log(`\nExpires: ${new Date(exp * 1000).toISOString()}`);
  console.log(`Team ID: ${teamId}`);
  console.log(`Services ID (sub): ${servicesId}`);
  console.log(`Key ID: ${keyId}`);
  console.log(
    `\nSupabase Client IDs should start with the Services ID, then native bundle IDs:\n  ${servicesId},com.sayitwell.app,host.exp.Exponent`
  );
}

main();
