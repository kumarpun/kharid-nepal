import mysql from 'mysql2/promise';

let pool;

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'kharid_nepal',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: true } } : {}),
    });
  }
  return pool;
}

export async function query(sql, params = []) {
  const pool = getPool();
  const safeParams = params.map((p) => (p === null || p === undefined ? null : String(p)));
  const [rows] = await pool.execute(sql, safeParams);
  return rows;
}

export async function getConnection() {
  const pool = getPool();
  return pool.getConnection();
}
