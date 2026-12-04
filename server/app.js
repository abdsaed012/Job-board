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

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err?.code === '22P02') {
    return res.status(400).json({ error: 'Invalid id.' });
  }
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

export default app;
