import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { APPLICATION_SELECT } from './applications.routes.js';

const router = Router();

const JOB_FIELDS = [
  'title',
  'company',
  'description',
  'location',
  'category',
  'salary_min',
  'salary_max',
  'closing_date',
  'status',
];

// A job is "open" only if its status is open and the closing date has not passed.
const IS_OPEN_SQL = `(status = 'open' AND (closing_date IS NULL OR closing_date >= CURRENT_DATE))`;

function cleanJob(body, { partial }) {
  const out = {};
  for (const key of JOB_FIELDS) {
    if (body?.[key] === undefined) continue;
    let value = body[key];
    if (key === 'salary_min' || key === 'salary_max') {
      value = value === '' || value === null ? null : Number(value);
      if (value !== null && (!Number.isFinite(value) || value < 0)) {
        throw Object.assign(new Error('Salary must be a positive number.'), { status: 400 });
      }
    } else if (key === 'closing_date') {
      value = value ? String(value).slice(0, 10) : null;
      if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw Object.assign(new Error('Closing date is not valid.'), { status: 400 });
      }
    } else if (key === 'status') {
      if (!['open', 'closed'].includes(value)) {
        throw Object.assign(new Error('Status must be open or closed.'), { status: 400 });
      }
    } else {
      value = String(value ?? '').trim();
    }
    out[key] = value;
  }

  if (!partial) {
    if (!out.title) throw Object.assign(new Error('Title is required.'), { status: 400 });
    if (!out.company) throw Object.assign(new Error('Company is required.'), { status: 400 });
  }
  if (out.salary_min != null && out.salary_max != null && out.salary_min > out.salary_max) {
    throw Object.assign(new Error('Minimum salary cannot be more than maximum salary.'), {
      status: 400,
    });
  }
  return out;
}

function sendError(res, next, err) {
  if (err?.status) return res.status(err.status).json({ error: err.message });
  next(err);
}

async function loadOwnedJob(req, res) {
  const job = await queryOne('SELECT * FROM jobs WHERE id = $1', [req.params.id]);
  if (!job) {
    res.status(404).json({ error: 'Job not found.' });
    return null;
  }
  if (job.employer_id !== req.profile.id && req.profile.role !== 'admin') {
    res.status(403).json({ error: 'You can only change your own jobs.' });
    return null;
  }
  return job;
}

// Public: open jobs, newest first.
router.get('/', async (_req, res, next) => {
  try {
    const jobs = await query(`SELECT * FROM jobs WHERE ${IS_OPEN_SQL} ORDER BY created_at DESC`);
    res.json({ data: jobs });
  } catch (err) {
    next(err);
  }
});

// Employer: my jobs (open and closed).
router.get('/mine', requireRole('employer', 'admin'), async (req, res, next) => {
  try {
    const jobs = await query(
      'SELECT * FROM jobs WHERE employer_id = $1 ORDER BY created_at DESC',
      [req.profile.id]
    );
    res.json({ data: jobs });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const job = await queryOne('SELECT * FROM jobs WHERE id = $1', [req.params.id]);
    res.json({ data: job });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole('employer', 'admin'), async (req, res, next) => {
  try {
    const job = cleanJob(req.body, { partial: false });
    const keys = Object.keys(job);
    const values = keys.map((k) => job[k]);
    const created = await queryOne(
      `INSERT INTO jobs (employer_id, ${keys.join(', ')})
       VALUES ($1, ${keys.map((_, i) => `$${i + 2}`).join(', ')})
       RETURNING *`,
      [req.profile.id, ...values]
    );
    res.status(201).json({ data: created });
  } catch (err) {
    sendError(res, next, err);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const job = await loadOwnedJob(req, res);
    if (!job) return;
    const patch = cleanJob(req.body, { partial: true });
    const keys = Object.keys(patch);
    if (keys.length === 0) return res.json({ data: job });

    const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
    const updated = await queryOne(
      `UPDATE jobs SET ${sets}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [job.id, ...keys.map((k) => patch[k])]
    );
    res.json({ data: updated });
  } catch (err) {
    sendError(res, next, err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const job = await loadOwnedJob(req, res);
    if (!job) return;
    await query('DELETE FROM jobs WHERE id = $1', [job.id]);
    res.json({ data: { id: job.id } });
  } catch (err) {
    next(err);
  }
});

// Employer: applicants for one of my jobs.
router.get('/:id/applications', requireAuth, async (req, res, next) => {
  try {
    const job = await loadOwnedJob(req, res);
    if (!job) return;
    const rows = await query(`${APPLICATION_SELECT} WHERE a.job_id = $1 ORDER BY a.created_at DESC`, [
      job.id,
    ]);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
