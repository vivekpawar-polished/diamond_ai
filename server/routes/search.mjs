// POST /api/search — extract filters then query diamonds
import { Router } from "express";
import { connect, searchDiamonds } from "../../src/services/database.mjs";
import { extractFilters } from "../../src/features/diamond-search/extract-filters.mjs";

const router = Router();

router.post("/", async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const filters = await extractFilters(message);
  if (!filters.shape && !filters.carat && !filters.budget_inr) {
    return res.json({ filters, stones: [], note: "Ye diamond se related nahi lag raha. Shape, carat ya budget batao." });
  }

  const db = await connect();
  try {
    const stones = await searchDiamonds(db, filters);
    const note = stones.length === 0 ? "Koi match nahi mila. Budget ya carat thoda badal ke dekho." : null;
    res.json({ filters, stones, note });
  } finally {
    await db.end();
  }
});

export default router;
