// Thin wrappers over existing features — no logic copied
import { extractFilters } from "../diamond-search/extract-filters.mjs";
import { connect, searchDiamonds } from "../../services/database.mjs";
import { answerQuestion } from "../policy-rag/answer.mjs";

export const TOOLS = {
  search_diamonds: {
    name: "search_diamonds",
    description: "Find diamonds by shape, carat, budget. Args: { message }",
    async run({ message }) {
      if (!message?.trim()) return { error: "message required" };
      const filters = await extractFilters(message);
      if (!filters.shape && !filters.carat && !filters.budget_inr) {
        return { filters, stones: [], note: "No diamond filters found in message." };
      }
      const db = await connect();
      try {
        const stones = await searchDiamonds(db, filters);
        return { filters, stones, note: stones.length === 0 ? "No matching stones found." : null };
      } finally {
        await db.end();
      }
    },
  },

  answer_policy: {
    name: "answer_policy",
    description: "Answer store policy questions. Args: { question }",
    async run({ question }) {
      if (!question?.trim()) return { error: "question required" };
      const db = await connect();
      try {
        const { answer, sources, refused, reason, ungroundedNumbers } = await answerQuestion(db, question);
        return { answer, sources, refused, ...(reason && { reason, ungroundedNumbers }) };
      } finally {
        await db.end();
      }
    },
  },
};
