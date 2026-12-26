import fs from 'node:fs';
import crypto from 'node:crypto';
import { buildReadershipSummary } from './lib/readership-summary.mjs';

const propertyId = process.env.GA4_PROPERTY_ID;
const serviceAccountRaw = process.env.GA4_SERVICE_ACCOUNT_JSON;
const outputPath = 'public/data/analytics-summary.json';

if (!propertyId || !serviceAccountRaw) {
  console.log('GA4 credentials are not configured; skipping readership update.');
  process.exit(0);
}

const serviceAccount = JSON.parse(serviceAccountRaw);
const b64url = (input) => Buffer.from(input).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
const payload = b64url(JSON.stringify({
  iss: serviceAccount.client_email,
  scope: 'https://www.googleapis.com/auth/analytics.readonly',
  aud: 'https://oauth2.googleapis.com/token',
  iat: now,
  exp: now + 3600
}));
const unsignedJwt = `${header}.${payload}`;
const signature = crypto.sign('RSA-SHA256', Buffer.from(unsignedJwt), serviceAccount.private_key).toString('base64url');
const assertion = `${unsignedJwt}.${signature}`;

const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion })
});
if (!tokenResponse.ok) throw new Error(`OAuth token request failed: ${tokenResponse.status}`);
const { access_token: accessToken } = await tokenResponse.json();
const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`;

async function runReport(body) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GA4 Data API failed (${response.status}): ${text.slice(0, 500)}`);
  }
  return response.json();
}

const archivePath = 'public/data/analytics-yearly.json';
const previousArchive = fs.existsSync(archivePath) ? JSON.parse(fs.readFileSync(archivePath, 'utf8')) : null;
if (previousArchive && previousArchive.propertyId !== String(propertyId)) throw new Error('GA4 property differs from the saved annual archive.');
const { annualArchive, ...summary } = await buildReadershipSummary(runReport, new Date(), previousArchive);

fs.mkdirSync('public/data', { recursive: true });
if (annualArchive) {
  annualArchive.propertyId = String(propertyId);
  fs.writeFileSync(archivePath, `${JSON.stringify(annualArchive, null, 2)}\n`, 'utf8');
}
fs.writeFileSync(outputPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
console.log(`Updated ${outputPath}`);
