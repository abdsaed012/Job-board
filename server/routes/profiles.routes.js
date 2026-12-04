import { Router } from 'express';
import { queryOne } from '../db.js';
import { PROFILE_FIELDS, requireAuth } from '../auth.js';

const router = Router();

router.get('/me', requireAuth, (req, res) => {
  res.json({ data: req.profile });
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const fullName =
      req.body?.full_name !== undefined ? String(req.body.full_name).trim() : req.profile.full_name;
    const organization =
      req.body?.organization_name !== undefined
        ? String(req.body.organization_name).trim() || null
        : req.profile.organization_name;

    if (!fullName) return res.status(400).json({ error: 'Full name is required.' });

    const profile = await queryOne(
      `UPDATE profiles SET full_name = $1, organization_name = $2
       WHERE id = $3 RETURNING ${PROFILE_FIELDS}`,
      [fullName, organization, req.profile.id]
    );
    res.json({ data: profile });
  } catch (err) {
    next(err);
  }
});

export default router;
