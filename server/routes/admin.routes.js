import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { PROFILE_FIELDS, requireRole } from '../auth.js';

const router = Router();

router.use(requireRole('admin'));

// All users with simple counts.
router.get('/users', async (_req, res, next) => {
  try {
    const users = await query(
      `SELECT ${PROFILE_FIELDS.split(', ').map((f) => `p.${f}`).join(', ')},
              (SELECT COUNT(*)::int FROM jobs j WHERE j.employer_id = p.id) AS jobs_count,
              (SELECT COUNT(*)::int FROM applications a WHERE a.seeker_id = p.id) AS applications_count
       FROM profiles p ORDER BY p.created_at DESC`
    );
    res.json({ data: users });
  } catch (err) {
    next(err);
  }
});

// Activate or deactivate a user.
router.patch('/users/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.profile.id) {
      return res.status(400).json({ error: 'You cannot deactivate your own account.' });
    }
    const isActive = Boolean(req.body?.is_active);
    const user = await queryOne(
      `UPDATE profiles SET is_active = $1 WHERE id = $2 RETURNING ${PROFILE_FIELDS}`,
      [isActive, req.params.id]
    );
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ data: user });
  } catch (err) {
    next(err);
  }
});

// Every job (open and closed) with who posted it and how many applied.
router.get('/jobs', async (_req, res, next) => {
  try {
    const jobs = await query(
      `SELECT j.*, p.full_name AS employer_name,
              (j.status = 'open' AND (j.closing_date IS NULL OR j.closing_date >= CURRENT_DATE)) AS is_open,
              (SELECT COUNT(*)::int FROM applications a WHERE a.job_id = j.id) AS applications_count
       FROM jobs j JOIN profiles p ON p.id = j.employer_id
       ORDER BY j.created_at DESC`
    );
    res.json({ data: jobs });
  } catch (err) {
    next(err);
  }
});

// Site totals for the admin dashboard.
router.get('/stats', async (_req, res, next) => {
  try {
    const stats = await queryOne(
      `SELECT
         (SELECT COUNT(*)::int FROM profiles) AS users,
         (SELECT COUNT(*)::int FROM jobs) AS jobs,
         (SELECT COUNT(*)::int FROM jobs WHERE status = 'open' AND (closing_date IS NULL OR closing_date >= CURRENT_DATE)) AS open_jobs,
         (SELECT COUNT(*)::int FROM applications) AS applications`
    );
    res.json({ data: stats });
  } catch (err) {
    next(err);
  }
});

export default router;
