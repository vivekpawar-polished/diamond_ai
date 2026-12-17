// Classifies a message as "diamond_search" | "policy_question" | "greeting" | "capabilities" | "thanks" | "goodbye" | "other"
import { chatStructured } from "../../services/ollama.mjs";
import { parseBudget } from "../diamond-search/parse-budget.mjs";
import { routerPrompt } from "../../prompts/router-prompt.mjs";
import { SHAPES } from "../../../config/index.mjs";

const schema = {
  type: "object",
  properties: {
    route: {
      type: "string",
      enum: ["diamond_search", "policy_question", "greeting", "capabilities", "thanks", "goodbye", "other"],
    },
  },
  required: ["route"],
};

// Policy keywords — if any match, skip LLM and route directly
const POLICY_KEYWORDS = /\b(return|refund|warranty|certificate|delivery|shipping|payment|emi|instal|resize|resizing|policy|wapas|waapas|guarantee|garanti|vapas)\b/i;

// Smalltalk code pre-checks — avoids LLM call for common patterns
const GREETING_RE     = /^\s*(hi|hello|hey|namaste|namaskar|salaam|hola|salam|good\s*(morning|evening|afternoon)|subah|shaam)\b[!?.,\s]*$/i;
const THANKS_RE       = /^\s*(thanks?|thank\s*you|shukriya|dhanyavad|shukriyaa|thx|ty)\b[!?.,\s]*$/i;
const GOODBYE_RE      = /^\s*(bye|goodbye|good\s*bye|alvida|phir\s*milenge|see\s*you|ciao|tata)\b[!?.,\s]*$/i;
const CAPABILITIES_RE = /\b(kya\s*kar\s*sakte|kya\s*karte|help|madad|capabilities?|features?|aap\s*kya|tum\s*kya|what\s*can\s*you|what\s*do\s*you)\b/i;

export async function classify(message) {
  if (!message?.trim()) return "other";

  // Code pre-checks for smalltalk (no LLM needed)
  if (GREETING_RE.test(message))     return "greeting";
  if (THANKS_RE.test(message))       return "thanks";
  if (GOODBYE_RE.test(message))      return "goodbye";
  if (CAPABILITIES_RE.test(message)) return "capabilities";

  // Pre-check: diamond signals -> diamond_search (no LLM), unless policy keyword present
  const lower     = message.toLowerCase();
  const hasShape  = SHAPES.some((s) => lower.includes(s));
  const hasCarat  = /\b(carat|ct|karat)\b/i.test(message);
  const hasBudget = parseBudget(message) !== null;
  const hasPolicy = POLICY_KEYWORDS.test(message);

  if (!hasPolicy && (hasShape || hasCarat || hasBudget)) return "diamond_search";

  // LLM for everything else
  const out   = await chatStructured(routerPrompt, message, schema);
  const valid = ["diamond_search", "policy_question", "greeting", "capabilities", "thanks", "goodbye", "other"];
  return valid.includes(out.route) ? out.route : "other";
}
