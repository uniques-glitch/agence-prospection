import pg from "pg";

// Une seule connexion partagée pour tout le serveur.
const globalForDb = globalThis as unknown as { pool?: pg.Pool };

export const pool =
  globalForDb.pool ??
  new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function logActivity(
  userId: number | null,
  brandId: number | null,
  action: string,
  detail?: string,
) {
  await query(
    "INSERT INTO activity (user_id, brand_id, action, detail) VALUES ($1, $2, $3, $4)",
    [userId, brandId, action, detail ?? null],
  );
}
