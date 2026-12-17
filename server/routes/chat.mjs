// POST /api/chat — classify message then dispatch to search, policy, or smalltalk
import { Router } from "express";
import { classify } from "../../src/features/router/classify.mjs";
import { extractFilters } from "../../src/features/diamond-search/extract-filters.mjs";
import { connect, searchDiamonds } from "../../src/services/database.mjs";
import { answerQuestion } from "../../src/features/policy-rag/answer.mjs";
import { getSmallTalkReply } from "../../config/messages.mjs";

const router = Router();
const SMALLTALK = new Set(["greeting", "capabilities", "thanks", "goodbye", "other"]);

router.post("/", async (req, res) => {
  const { message } = req.body;
  if (!message?.trim())     return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const route = await classify(message);

  if (SMALLTALK.has(route)) {
    return res.json({ route, reply: getSmallTalkReply(route, message), stones: null, filters: null, sources: null, chunks: null, steps: null });
  }

  if (route === "diamond_search") {
    const filters = await extractFilters(message);
    if (!filters.shape && !filters.carat && !filters.budget_inr) {
      return res.json({ route, reply: "Ye diamond se related nahi lag raha. Shape, carat ya budget batao.", stones: null, filters, sources: null, chunks: null, steps: null });
    }
    const db = await connect();
    try {
      const stones = await searchDiamonds(db, filters);
      const reply  = stones.length === 0 ? "Koi match nahi mila. Budget ya carat thoda badal ke dekho." : `${stones.length} diamond mile.`;
      return res.json({ route, reply, stones, filters, sources: null, chunks: null, steps: null });
    } finally { await db.end(); }
  }

  if (route === "policy_question") {
    const db = await connect();
    try {
      const { answer, rows, sources } = await answerQuestion(db, message);
      const chunks = rows.map((r) => ({ heading: r.heading, score: r.score }));
      return res.json({ route, reply: answer, stones: null, filters: null, sources, chunks, steps: null });
    } finally { await db.end(); }
  }
});

export default router;
