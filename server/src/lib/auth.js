import jwt from 'jsonwebtoken';
import { one } from '../db/index.js';
import { HttpError } from './http.js';

const COOKIE = 'wubbo_session';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function secret() {
  const s = process.env.JWT_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  return 'wubbo-dev-secret-do-not-use-in-production';
}

export function setSession(res, user) {
  const token = jwt.sign({ sub: user.id }, secret(), { expiresIn: '7d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE_MS,
    path: '/',
  });
}

export function clearSession(res) {
  res.clearCookie(COOKIE, { path: '/' });
}

export function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

/** Attaches req.user when a valid session cookie is present. Never rejects. */
export async function loadUser(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token) return next();
  try {
    const { sub } = jwt.verify(token, secret());
    const user = await one('SELECT id, name, email, role FROM users WHERE id = $1', [sub]);
    if (user) req.user = user;
  } catch {
    // expired or tampered token: treat as signed out
  }
  next();
}

export function requireUser(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Please sign in first.');
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) throw new HttpError(401, 'Please sign in first.');
  if (req.user.role !== 'admin') throw new HttpError(403, 'Admins only.');
  next();
}
