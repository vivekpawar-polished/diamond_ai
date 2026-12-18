// All DB operations for the diamond module
import pg from "pg";
import { DB_URL, RETRIEVE_K } from "../../config/index.mjs";
import { FILTER_CONFIG, COLOR_INDEX, CLARITY_INDEX } from "../config/filter-config.mjs";
import { ollamaEmbed } from "../utils/ollama.utils.mjs";

const SCALE_INDEX = { color: COLOR_INDEX, clarity: CLARITY_INDEX };

export async function getDbClient() {
  const db = new pg.Client({ connectionString: DB_URL });
  await db.connect();
  return db;
}

export async function getDiamondCount() {
  const db = new pg.Client({ connectionString: DB_URL });
  try {
    await db.connect();
    const { rows } = await db.query("SELECT count(*) FROM diamonds");
    return { ok: true, count: Number(rows[0].count) };
  } catch {
    return { ok: false, count: 0 };
  } finally {
    await db.end().catch(() => {});
  }
}

export async function queryDiamonds(db, f, options = {}) {
  const where  = [];
  const params = [];
  const sortOrder = options.sortOrder ?? "price_asc";
  const limit = options.limit ?? 10;

  if (!["price_asc", "price_desc"].includes(sortOrder)) throw new Error("Invalid diamond sort order");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Diamond result limit must be between 1 and 100");

  function p(val) { params.push(val); return `$${params.length}`; }

  for (const cfg of FILTER_CONFIG) {
    if (cfg.supportsRange) {
      const minVal = f[`min_${cfg.key}`] ?? null;
      const maxVal = f[`max_${cfg.key}`] ?? null;
      if (minVal == null && maxVal == null) continue;

      if (cfg.type === "numeric") {
        if (cfg.exactTolerance != null && minVal != null && maxVal != null && minVal === maxVal) {
          where.push(`${cfg.column} BETWEEN ${p(minVal - cfg.exactTolerance)} AND ${p(maxVal + cfg.exactTolerance)}`);
        } else {
          if (minVal != null) where.push(`${cfg.column} >= ${p(minVal)}`);
          if (maxVal != null) where.push(`${cfg.column} <= ${p(maxVal)}`);
        }
      } else if (cfg.type === "enum_range") {
        const scale  = cfg.orderedScale;
        const idx    = SCALE_INDEX[cfg.key];
        const lo     = minVal != null ? (idx[minVal] ?? 0)              : 0;
        const hi     = maxVal != null ? (idx[maxVal] ?? scale.length-1) : scale.length - 1;
        const inList = scale.slice(lo, hi + 1);
        if (inList.length === 1)    where.push(`${cfg.column} = ${p(inList[0])}`);
        else if (inList.length > 1) where.push(`${cfg.column} = ANY(${p(inList)})`);
      }
    } else {
      const val = f[cfg.key] ?? null;
      if (val == null) continue;
      if (cfg.type === "string") where.push(`${cfg.column} = ${p(val)}`);
      else                       where.push(`LOWER(${cfg.column}) = LOWER(${p(val)})`);
    }
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const sql = `SELECT id, stock_id, shape, carat::float AS carat, color, clarity,
                      cut, polish, symmetry, fluorescence, lab, cert_no,
                      price_inr, depth_pct::float, table_pct::float,
                      length_mm::float, width_mm::float, depth_mm::float,
                      ratio::float, availability
               FROM diamonds
               ${whereClause}
               ORDER BY price_inr ${sortOrder === "price_desc" ? "DESC" : "ASC"}, id
               LIMIT ${p(limit)}`;

  const { rows } = await db.query(sql, params);
  return rows;
}

export async function retrieveChunks(db, question, k = RETRIEVE_K) {
  const vec = "[" + (await ollamaEmbed(question, "query")).join(",") + "]";
  const { rows } = await db.query(
    `SELECT heading, content, 1 - (embedding <=> $1::vector) AS score
     FROM doc_chunks ORDER BY embedding <=> $1::vector LIMIT ${Number(k)}`,
    [vec]
  );
  return rows;
}
