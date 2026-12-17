// Embeds a query and retrieves top-k matching doc_chunks from pgvector
import { embed } from "../../services/ollama.mjs";
import { RETRIEVE_K } from "../../../config/index.mjs";

export const toVector = (arr) => "[" + arr.join(",") + "]";

export async function retrieve(db, question, k = RETRIEVE_K) {
  const qVec = toVector(await embed(question, "query"));
  const { rows } = await db.query(
    `SELECT heading, content, 1 - (embedding <=> $1::vector) AS score
     FROM doc_chunks ORDER BY embedding <=> $1::vector LIMIT ${Number(k)}`,
    [qVec]
  );
  return rows;
}
