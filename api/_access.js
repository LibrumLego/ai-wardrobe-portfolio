import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'wardrobe_access';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 90;

function configuredCode() {
  return String(process.env.WARDROBE_ACCESS_CODE || '').trim();
}

function cookieValue(request, name) {
  const cookies = String(request.headers?.cookie || '').split(';');
  const pair = cookies.map(value => value.trim()).find(value => value.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : '';
}

function signature(expiresAt, code) {
  return createHmac('sha256', code).update(`wardrobe-access:${expiresAt}`).digest('base64url');
}

function safelyMatches(left, right) {
  const first = Buffer.from(left);
  const second = Buffer.from(right);
  return first.length === second.length && timingSafeEqual(first, second);
}

export function accessIsConfigured() {
  return configuredCode().length >= 8;
}

export function hasAccess(request) {
  const code = configuredCode();
  if (code.length < 8) return false;
  const [expiresAt, receivedSignature] = cookieValue(request, COOKIE_NAME).split('.');
  if (!/^\d+$/.test(expiresAt || '') || !receivedSignature || Number(expiresAt) < Date.now()) return false;
  return safelyMatches(receivedSignature, signature(expiresAt, code));
}

export function requireAccess(request, response) {
  if (!accessIsConfigured()) {
    response.status(503).json({ error: 'access_not_configured' });
    return false;
  }
  if (!hasAccess(request)) {
    response.status(401).json({ error: 'access_required' });
    return false;
  }
  return true;
}

export function grantAccess(response) {
  const code = configuredCode();
  const expiresAt = String(Date.now() + MAX_AGE_SECONDS * 1000);
  const value = `${expiresAt}.${signature(expiresAt, code)}`;
  response.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${MAX_AGE_SECONDS}`);
}

export function clearAccess(response) {
  response.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
}

export function matchesAccessCode(value) {
  const code = configuredCode();
  return code.length >= 8 && safelyMatches(String(value || ''), code);
}
