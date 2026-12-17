// Postgres connection and diamond search query
import pg from "pg";
import { DB_URL } from "../../config/index.mjs";

export async function connect() {
  const db = new pg.Client({ connectionString: DB_URL });
  await db.connect();
  return db;
}

export async function searchDiamonds(db, f, { verbose = false } = {}) {
  const where = [];
  const params = [];
  if (f.shape) {
    params.push(f.shape);
    where.push(`shape = $${params.length}`);
  }
  if (f.carat) {
    params.push(f.carat - 0.1, f.carat + 0.1);
    where.push(`carat BETWEEN $${params.length - 1} AND $${params.length}`);
  }
  if (f.budget_inr) {
    params.push(f.budget_inr);
    where.push(`price_inr <= $${params.length}`);
  }
  const sql = `SELECT id, shape, carat::float AS carat, color, clarity, price_inr FROM diamonds
               WHERE ${where.join(" AND ")} ORDER BY price_inr, id LIMIT 5`;
  if (verbose) console.log("SQL:", sql.replace(/\s+/g, " "), params);
  const { rows } = await db.query(sql, params);
  return rows;
}
