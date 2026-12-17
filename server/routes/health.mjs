// GET /api/health — checks Node, Ollama, and database
import { Router } from "express";
import pg from "pg";
import { OLLAMA_URL, DB_URL, CHAT_MODEL, EMBED_MODEL } from "../../config/index.mjs";

const router = Router();

router.get("/", async (_req, res) => {
  const status = { node: process.versions.node, ollama: false, models: {}, database: false };

  try {
    const data = await fetch(`${OLLAMA_URL}/api/tags`).then((r) => r.json());
    const names = data.models.map((m) => m.name);
    status.ollama = true;
    status.models[CHAT_MODEL]  = names.includes(CHAT_MODEL + ":latest");
    status.models[EMBED_MODEL] = names.includes(EMBED_MODEL + ":latest");
  } catch {}

  const db = new pg.Client({ connectionString: DB_URL });
  try {
    await db.connect();
    const { rows } = await db.query("SELECT count(*) FROM diamonds");
    status.database = true;
    status.diamondCount = Number(rows[0].count);
  } catch {}
  finally { await db.end().catch(() => {}); }

  const ok = status.ollama && status.database;
  res.status(ok ? 200 : 503).json(status);
});

export default router;
