-- Job Board database (PostgreSQL)
-- Run this once in the Neon SQL Editor to create the tables.

CREATE TABLE IF NOT EXISTS profiles (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email             VARCHAR(255) NOT NULL UNIQUE,
  password_hash     VARCHAR(255) NOT NULL,
  full_name         VARCHAR(150) NOT NULL,
  role              VARCHAR(20)  NOT NULL DEFAULT 'job_seeker'
                    CHECK (role IN ('admin', 'employer', 'job_seeker')),
  organization_name VARCHAR(150),
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title        VARCHAR(150) NOT NULL,
  company      VARCHAR(150) NOT NULL,
  description  TEXT         NOT NULL DEFAULT '',
  location     VARCHAR(100) NOT NULL DEFAULT '',
  category     VARCHAR(100) NOT NULL DEFAULT '',
  salary_min   NUMERIC(12, 2),
  salary_max   NUMERIC(12, 2),
  closing_date DATE,
  status       VARCHAR(10)  NOT NULL DEFAULT 'open'
               CHECK (status IN ('open', 'closed')),
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS jobs_employer_idx ON jobs (employer_id);

CREATE TABLE IF NOT EXISTS applications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  seeker_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message     TEXT NOT NULL DEFAULT '',
  cv_link     VARCHAR(500),
  status      VARCHAR(15) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id, seeker_id)
);

CREATE INDEX IF NOT EXISTS applications_seeker_idx ON applications (seeker_id);
