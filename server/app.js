import express from 'express';
import cookieParser from 'cookie-parser';
import { loadUser } from './auth.js';
import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profiles.routes.js';
import jobRoutes from './routes/jobs.routes.js';
import applicationRoutes from './routes/applications.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(loadUser);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

// Friendly, non-secret explanations for common setup problems.
const SETUP_HINTS = {
  ENOTFOUND: 'Database address not found. Check DATABASE_URL in Vercel.',
  ECONNREFUSED: 'Database refused the connection. Check DATABASE_URL in Vercel.',
  ETIMEDOUT: 'Database connection timed out.',
  '28P01': 'Database password is wrong. Check DATABASE_URL in Vercel.',
  '3D000': 'Database name not found. Check DATABASE_URL in Vercel.',
  '42P01': 'Tables are missing. Run db/schema.sql in the Neon SQL Editor.',
  ERR_INVALID_URL: 'DATABASE_URL is not a valid connection string.',
  BAD_DATABASE_URL:
    'DATABASE_URL must start with postgresql:// (remove any name, quotes or "psql" before it).',
};

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err?.code === '22P02') {
    return res.status(400).json({ error: 'Invalid id.' });
  }
  const message = String(err?.message || '');
  let hint = SETUP_HINTS[err?.code];
  if (!hint && message.includes('DATABASE_URL is not set')) hint = 'DATABASE_URL is not set in Vercel.';
  if (!hint && message.includes('JWT_SECRET is not set')) hint = 'JWT_SECRET is not set in Vercel.';
  if (!hint && /Invalid URL|connection string/i.test(message)) {
    hint = 'DATABASE_URL is not a valid connection string.';
  }
  res.status(500).json({
    error: hint || 'Something went wrong on the server.',
    code: err?.code || null,
  });
});

export default app;
