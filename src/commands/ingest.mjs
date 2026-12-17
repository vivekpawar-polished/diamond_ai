// Policy RAG: ingest data/docs/*.md into pgvector doc_chunks table
import { readdirSync, readFileSync } from "node:fs";
import { connect } from "../services/database.mjs";
import { embed, } from "../services/ollama.mjs";
import { chunkMarkdown } from "../features/policy-rag/chunk.mjs";
import { toVector } from "../features/policy-rag/retrieve.mjs";

export async function runIngest() {
  const db = await connect();
  try {
    await db.query("CREATE EXTENSION IF NOT EXISTS vector");
    await db.query(`CREATE TABLE IF NOT EXISTS doc_chunks (
      id        SERIAL PRIMARY KEY,
      source    TEXT NOT NULL,
      heading   TEXT NOT NULL,
      content   TEXT NOT NULL,
      embedding vector(768) NOT NULL
    )`);
    await db.query("TRUNCATE doc_chunks RESTART IDENTITY");

    const files = readdirSync("data/docs").filter((f) => f.endsWith(".md"));
    let total = 0;
    for (const file of files) {
      const chunks = chunkMarkdown(readFileSync(`data/docs/${file}`, "utf8"));
      for (const c of chunks) {
        const vec = await embed(c.content, "document");
        await db.query(
          "INSERT INTO doc_chunks (source, heading, content, embedding) VALUES ($1, $2, $3, $4::vector)",
          [file, c.heading, c.content, toVector(vec)]
        );
        total++;
        console.log(`saved: ${file} / ${c.heading} (${vec.length} numbers)`);
      }
    }
    console.log(`\nTotal ${total} chunks save hue.`);
  } finally {
    await db.end();
  }
}
