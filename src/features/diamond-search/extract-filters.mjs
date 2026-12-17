// Calls Ollama to extract {shape, carat, budget_inr} from a customer message
import { chatStructured } from "../../services/ollama.mjs";
import { parseBudget } from "./parse-budget.mjs";
import { extractFiltersPrompt } from "../../prompts/extract-filters.mjs";
import { SHAPES } from "../../../config/index.mjs";

const schema = {
  type: "object",
  properties: {
    shape:      { type: ["string", "null"] },
    carat:      { type: ["number", "null"] },
    budget_inr: { type: ["number", "null"] },
  },
  required: ["shape", "carat", "budget_inr"],
};

export async function extractFilters(message) {
  const out = await chatStructured(extractFiltersPrompt, message, schema);

  const hasNumber = /\d|lakh|lac|\bL\b|hazar|hazaar/i.test(message);
  if (!hasNumber) {
    out.carat = null;
    out.budget_inr = null;
  }
  out.budget_inr = parseBudget(message);
  const shape = typeof out.shape === "string" ? out.shape.toLowerCase().trim() : null;
  out.shape = SHAPES.includes(shape) ? shape : null;
  return out;
}
