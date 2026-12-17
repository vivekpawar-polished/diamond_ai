// Full RAG flow: retrieve chunks -> LLM answer -> grounding check -> checkAnswer helper
import { chat } from "../../services/ollama.mjs";
import { retrieve } from "./retrieve.mjs";
import { buildAnswerPrompt } from "../../prompts/answer.mjs";
import { findUngroundedNumbers } from "./grounding.mjs";
import { MIN_SCORE } from "../../../config/index.mjs";

export const REFUSAL = "Is baare mein meri jaankari mein kuch nahi hai.";

export async function answerQuestion(db, question) {
  const rows = await retrieve(db, question);
  const good = rows.filter((r) => r.score >= MIN_SCORE);
  if (good.length === 0) {
    return { answer: REFUSAL + " Kripya hamari team se sampark karein.", rows, sources: [], refused: true };
  }

  const context = good.map((r) => r.content).join("\n\n---\n\n");
  const answer  = await chat(buildAnswerPrompt(context), question);

  // Grounding check: reject answers that contain numbers not in the context
  const ungroundedNumbers = findUngroundedNumbers(answer, context);
  if (ungroundedNumbers.length > 0) {
    return {
      answer: REFUSAL + " Kripya hamari team se sampark karein.",
      rows, sources: [], refused: true,
      reason: "ungrounded_number", ungroundedNumbers,
    };
  }

  return { answer, rows, sources: good.map((r) => r.heading), refused: answer.includes("jaankari mein kuch nahi") };
}

// Code-only answer checker (no AI judge)
export function checkAnswer(c, result) {
  if (c.refuse) {
    return result.refused ? [] : [`refuse karna chahiye tha, par jawab diya: "${result.answer}"`];
  }
  if (result.refused) return ["jawab document mein hai, par bot ne refuse kar diya"];
  const text = result.answer.toLowerCase();
  const missing = [];
  for (const options of c.mustContain) {
    if (!options.some((w) => text.includes(w.toLowerCase()))) missing.push(options.join(" / "));
  }
  return missing.map((m) => `jawab mein ye nahi mila: ${m}`);
}
