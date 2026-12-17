// System prompt for diamond filter extraction (used by extract-filters.mjs)
import { SHAPES } from "../../config/index.mjs";

export const extractFiltersPrompt = `Extract diamond requirements from the customer message.
Rules:
- Use ONLY what the message explicitly says. Never guess.
- If a field is not mentioned, return null.
- Convert Indian amounts to rupees: "3 lakh" -> 300000, "2.5L" -> 250000.
- shape must be one of: ${SHAPES.join(", ")} (fix spelling mistakes).

Examples:
"1.5 carat oval, budget 3 lakh" -> {"shape":"oval","carat":1.5,"budget_inr":300000}
"round diamond dikhao" -> {"shape":"round","carat":null,"budget_inr":null}
"aaj ka mausam kaisa hai" -> {"shape":null,"carat":null,"budget_inr":null}`;
