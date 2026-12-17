// Chat command: classify message -> dispatch to search, RAG, or smalltalk -> print result
import { classify } from "../features/router/classify.mjs";
import { extractFilters } from "../features/diamond-search/extract-filters.mjs";
import { connect, searchDiamonds } from "../services/database.mjs";
import { answerQuestion } from "../features/policy-rag/answer.mjs";
import { getSmallTalkReply } from "../../config/messages.mjs";

const SMALLTALK = new Set(["greeting", "capabilities", "thanks", "goodbye", "other"]);

export async function runChat(message) {
  if (!message?.trim()) { console.log("Message likhiye."); return; }

  const route = await classify(message);
  console.log(`Route: ${route}\n`);

  if (SMALLTALK.has(route)) {
    console.log(getSmallTalkReply(route, message));
    return;
  }

  if (route === "diamond_search") {
    const filters = await extractFilters(message);
    console.log("Filters:", filters);
    if (!filters.shape && !filters.carat && !filters.budget_inr) {
      console.log("\nYe diamond se related nahi lag raha. Shape, carat ya budget batao.");
      return;
    }
    const db = await connect();
    try {
      const rows = await searchDiamonds(db, filters, { verbose: true });
      if (rows.length === 0) {
        console.log("\nKoi match nahi mila. Budget ya carat thoda badal ke dekho.");
      } else {
        console.log(`\n${rows.length} diamond mile:`);
        for (const r of rows)
          console.log(`- ${r.shape}  ${r.carat} ct  ${r.color}/${r.clarity}  Rs ${r.price_inr.toLocaleString("en-IN")}`);
      }
    } finally { await db.end(); }
    return;
  }

  if (route === "policy_question") {
    const db = await connect();
    try {
      const { answer, rows, sources } = await answerQuestion(db, message);
      console.log("Mile hue tukde:");
      for (const r of rows) console.log(`  ${r.score.toFixed(3)}  ${r.heading}`);
      console.log("\nJawab:", answer);
      if (sources.length) console.log("\nSource:", sources.join(", "));
    } finally { await db.end(); }
  }
}
