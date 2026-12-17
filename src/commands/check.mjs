// Checks Node version, Ollama models, and DB connection
import pg from "pg";
import { OLLAMA_URL, DB_URL, CHAT_MODEL, EMBED_MODEL } from "../../config/index.mjs";

export async function runCheck() {
  let failed = false;
  const ok   = (m) => console.log("OK   " + m);
  const fail = (m) => { failed = true; console.log("FAIL " + m); };

  const major = Number(process.versions.node.split(".")[0]);
  major >= 18 ? ok("Node " + process.versions.node) : fail("Node 18 ya usse naya chahiye");

  try {
    const res   = await fetch(`${OLLAMA_URL}/api/tags`);
    const names = (await res.json()).models.map((m) => m.name);
    ok("Ollama chal raha hai");
    for (const model of [CHAT_MODEL, EMBED_MODEL]) {
      names.includes(model + ":latest") ? ok("Model " + model) : fail("Model missing: ollama pull " + model);
    }
  } catch {
    fail("Ollama se connect nahi hua. Ollama app start karo.");
  }

  const db = new pg.Client({ connectionString: DB_URL });
  try {
    await db.connect();
    const { rows } = await db.query("SELECT count(*) FROM diamonds");
    ok("Database: " + rows[0].count + " sample diamonds");
  } catch (e) {
    fail("Database: " + (e.message || e.code) + " (Docker Desktop chalu hai? 30 sec ruk ke dobara try karo)");
  } finally {
    await db.end().catch(() => {});
  }

  console.log(failed ? "\nUpar ke FAIL theek karo." : "\nSetup ready hai!");
  process.exitCode = failed ? 1 : 0;
}
