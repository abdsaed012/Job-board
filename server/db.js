import pg from 'pg';

const { Pool } = pg;

// Return NUMERIC columns (salaries) as numbers instead of strings.
pg.types.setTypeParser(1700, (value) => (value === null ? null : Number(value)));
// Return DATE columns (closing_date) as plain 'YYYY-MM-DD' text.
pg.types.setTypeParser(1082, (value) => value);

let pool;

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set.');
  }
  if (!/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL.trim())) {
    throw Object.assign(new Error('DATABASE_URL must start with postgresql://'), {
      code: 'BAD_DATABASE_URL',
    });
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL.trim(),
      max: 3,
    });
  }
  return pool;
}

export async function query(text, params = []) {
  const result = await getPool().query(text, params);
  return result.rows;
}

export async function queryOne(text, params = []) {
  const rows = await query(text, params);
  return rows[0] ?? null;
}
