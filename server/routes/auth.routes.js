import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, queryOne } from '../db.js';
import { PROFILE_FIELDS, setAuthCookie, clearAuthCookie, toUser } from '../auth.js';

const router = Router();

const SIGNUP_ROLES = ['employer', 'job_seeker'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name || '').trim();
    const role = SIGNUP_ROLES.includes(req.body?.role) ? req.body.role : 'job_seeker';
    const organization = String(req.body?.organization_name || '').trim() || null;

    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email.' });
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (!fullName) return res.status(400).json({ error: 'Full name is required.' });

    const existing = await queryOne('SELECT id FROM profiles WHERE email = $1', [email]);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    // The very first account becomes the admin (the PR Officer).
    const { count } = await queryOne('SELECT COUNT(*)::int AS count FROM profiles');
    const finalRole = count === 0 ? 'admin' : role;

    const hash = await bcrypt.hash(password, 10);
    const [profile] = await query(
      `INSERT INTO profiles (email, password_hash, full_name, role, organization_name)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${PROFILE_FIELDS}`,
      [email, hash, fullName, finalRole, organization]
    );

    setAuthCookie(res, profile.id);
    res.status(201).json({ user: toUser(profile), profile });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const row = await queryOne(
      `SELECT ${PROFILE_FIELDS}, password_hash FROM profiles WHERE email = $1`,
      [email]
    );
    const ok = row ? await bcrypt.compare(password, row.password_hash) : false;
    if (!ok) return res.status(401).json({ error: 'Wrong email or password.' });
    if (!row.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated.' });
    }

    const { password_hash: _hash, ...profile } = row;
    setAuthCookie(res, profile.id);
    res.json({ user: toUser(profile), profile });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.profile) return res.json({ user: null, profile: null });
  res.json({ user: toUser(req.profile), profile: req.profile });
});

export default router;
