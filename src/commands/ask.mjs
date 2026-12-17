// Policy RAG: ask a question, retrieve chunks, get LLM answer
import { connect } from "../services/database.mjs";
import { answerQuestion } from "../features/policy-rag/answer.mjs";

export async function runAsk(question) {
  const db = await connect();
  try {
    const { answer, rows, sources } = await answerQuestion(db, question);
    console.log("Sawaal:", question);
    console.log("\nMile hue tukde:");
    for (const r of rows) console.log(`  ${r.score.toFixed(3)}  ${r.heading}`);
    console.log("\nJawab:", answer);
    if (sources.length) console.log("\nSource (LLM ko diye gaye tukde):", sources.join(", "));
  } finally {
    await db.end();
  }
}
