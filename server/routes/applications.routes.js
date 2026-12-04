import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

const router = Router();

// Returns each application with its job and applicant nested,
// in the same shape the React pages already use.
export const APPLICATION_SELECT = `
  SELECT a.id, a.job_id, a.seeker_id, a.message, a.cv_link, a.status,
         a.created_at, a.updated_at,
         json_build_object(
           'id', j.id, 'company', j.company, 'title', j.title,
           'location', j.location, 'category', j.category,
           'status', j.status, 'closing_date', j.closing_date,
           'created_at', j.created_at
         ) AS jobs,
         json_build_object('id', p.id, 'full_name', p.full_name, 'email', p.email) AS profiles
  FROM applications a
  JOIN jobs j ON j.id = a.job_id
  JOIN profiles p ON p.id = a.seeker_id`;

const STATUSES = ['pending', 'accepted', 'rejected'];

function isValidLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

// Job seeker: apply to a job.
router.post('/', requireRole('job_seeker'), async (req, res, next) => {
  try {
    const jobId = req.body?.job_id;
    const message = String(req.body?.message || '').trim();
    const cvLink = String(req.body?.cv_link || '').trim() || null;

    if (!jobId) return res.status(400).json({ error: 'Job is required.' });
    if (cvLink && !isValidLink(cvLink)) {
      return res.status(400).json({ error: 'CV link must start with http:// or https://' });
    }

    const job = await queryOne(
      `SELECT id, status, closing_date,
              (closing_date IS NOT NULL AND closing_date < CURRENT_DATE) AS past_closing
       FROM jobs WHERE id = $1`,
      [jobId]
    );
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    if (job.status !== 'open' || job.past_closing) {
      return res.status(400).json({ error: 'This job is closed and no longer accepts applications.' });
    }

    const inserted = await queryOne(
      `INSERT INTO applications (job_id, seeker_id, message, cv_link)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (job_id, seeker_id) DO NOTHING
       RETURNING id`,
      [jobId, req.profile.id, message, cvLink]
    );
    if (!inserted) return res.status(409).json({ error: 'You already applied to this job.' });

    const row = await queryOne(`${APPLICATION_SELECT} WHERE a.id = $1`, [inserted.id]);
    res.status(201).json({ data: row });
  } catch (err) {
    next(err);
  }
});

// Job seeker: my applications.
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const rows = await query(
      `${APPLICATION_SELECT} WHERE a.seeker_id = $1 ORDER BY a.created_at DESC`,
      [req.profile.id]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// Has the current user already applied to this job?
router.get('/exists', requireAuth, async (req, res, next) => {
  try {
    const row = await queryOne(
      'SELECT 1 FROM applications WHERE job_id = $1 AND seeker_id = $2',
      [req.query.job_id, req.profile.id]
    );
    res.json({ data: Boolean(row) });
  } catch (err) {
    next(err);
  }
});

// Employer: total applicants across all my jobs.
router.get('/count', requireAuth, async (req, res, next) => {
  try {
    const { count } = await queryOne(
      `SELECT COUNT(*)::int AS count FROM applications a
       JOIN jobs j ON j.id = a.job_id WHERE j.employer_id = $1`,
      [req.profile.id]
    );
    res.json({ data: count });
  } catch (err) {
    next(err);
  }
});

// Employer: applicant count for a list of my jobs.
router.post('/count', requireAuth, async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body?.job_ids) ? req.body.job_ids : [];
    if (ids.length === 0) return res.json({ data: 0 });
    const { count } = await queryOne(
      `SELECT COUNT(*)::int AS count FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.job_id = ANY($1::uuid[]) AND j.employer_id = $2`,
      [ids, req.profile.id]
    );
    res.json({ data: count });
  } catch (err) {
    next(err);
  }
});

// Employer: accept or reject an application to one of my jobs.
router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' });

    const owner = await queryOne(
      `SELECT j.employer_id FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.id = $1`,
      [req.params.id]
    );
    if (!owner) return res.status(404).json({ error: 'Application not found.' });
    if (owner.employer_id !== req.profile.id && req.profile.role !== 'admin') {
      return res.status(403).json({ error: 'You can only review applications to your own jobs.' });
    }

    await query('UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2', [
      status,
      req.params.id,
    ]);
    const row = await queryOne(`${APPLICATION_SELECT} WHERE a.id = $1`, [req.params.id]);
    res.json({ data: row });
  } catch (err) {
    next(err);
  }
});

export default router;
