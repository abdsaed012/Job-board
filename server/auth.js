import jwt from 'jsonwebtoken';
import { queryOne } from './db.js';

const COOKIE_NAME = 'jb_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set.');
  return secret;
}

export function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: userId }, getSecret(), { expiresIn: '7d' });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

// Public profile fields (never send password_hash to the browser).
export const PROFILE_FIELDS =
  'id, email, full_name, role, organization_name, is_active, created_at';

export function toUser(profile) {
  return { id: profile.id, email: profile.email };
}

// Reads the login cookie and puts the profile on req.profile (or null).
export async function loadUser(req, _res, next) {
  req.profile = null;
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next();

  try {
    const { sub } = jwt.verify(token, getSecret());
    const profile = await queryOne(
      `SELECT ${PROFILE_FIELDS} FROM profiles WHERE id = $1`,
      [sub]
    );
    if (profile && profile.is_active) req.profile = profile;
  } catch {
    // Invalid or expired token: treat as logged out.
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.profile) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.profile) {
      return res.status(401).json({ error: 'Please log in first.' });
    }
    if (!roles.includes(req.profile.role)) {
      return res.status(403).json({ error: 'You are not allowed to do this.' });
    }
    next();
  };
}
