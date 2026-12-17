// POST /api/ask — retrieve chunks then answer with LLM
import { Router } from "express";
import { connect } from "../../src/services/database.mjs";
import { answerQuestion } from "../../src/features/policy-rag/answer.mjs";

const router = Router();

router.post("/", async (req, res) => {
  const { question } = req.body;
  if (!question?.trim()) return res.status(400).json({ error: "question is required" });
  if (question.length > 300) return res.status(400).json({ error: "question too long (max 300 chars)" });

  const db = await connect();
  try {
    const { answer, rows, sources, refused } = await answerQuestion(db, question);
    res.json({ answer, sources, chunks: rows, refused });
  } finally {
    await db.end();
  }
});

export default router;
