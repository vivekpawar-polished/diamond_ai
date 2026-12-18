// Domain helpers for diamond module: filter extraction, routing, policy answering
import { ollamaChatStructured, ollamaChat } from "../utils/ollama.utils.mjs";
import { FILTER_CONFIG, COLOR_INDEX, CLARITY_INDEX } from "../config/filter-config.mjs";
import { extractFiltersPrompt } from "./extract-filters.prompt.mjs";
import { routerPrompt } from "./router.prompt.mjs";
import { SHAPES, COLOR_GRADES, CLARITY_GRADES, CUT_GRADES, LAB_VALUES, MIN_SCORE } from "../../config/index.mjs";

const REFUSAL = "Is baare mein meri jaankari mein kuch nahi hai.";

// ── Budget parser ─────────────────────────────────────────────────────────────

const NUMBER_WORDS = { ek:1, do:2, teen:3, char:4, chaar:4, paanch:5, panch:5, chhe:6, che:6, saat:7, aath:8, nau:9, das:10, dedh:1.5, dhai:2.5, dhayi:2.5 };
const NUM = "(\\d+(?:\\.\\d+)?|" + Object.keys(NUMBER_WORDS).join("|") + ")";

function toNum(t) { return t in NUMBER_WORDS ? NUMBER_WORDS[t] : Number(t); }

function matchSingle(text, unit, mul) {
  const pre = "(?:under|below|upto|up\\s+to|max|maximum|se\\s+kam|ke\\s+andar|tak|mein|within|less\\s+than)\\s*";
  const m = text.match(new RegExp(pre + NUM + "\\s*(?:" + unit + ")", "i"))
         || text.match(new RegExp("\\b" + NUM + "\\s*(?:" + unit + ")"));
  return m ? Math.round(toNum(m[1]) * mul) : null;
}

function matchRange(text, unit, mul) {
  const sep = "(?:se|to|–|-|and|aur|between\\s+|se\\s+lekar)\\s*";
  const m = text.match(new RegExp("\\b" + NUM + "\\s*(?:" + unit + ")?\\s*" + sep + NUM + "\\s*(?:" + unit + ")", "i"));
  if (!m) return null;
  const a = Math.round(toNum(m[1]) * mul), b = Math.round(toNum(m[2]) * mul);
  return { min: Math.min(a, b), max: Math.max(a, b) };
}

function matchAbove(text, unit, mul) {
  const m = text.match(new RegExp("\\b" + NUM + "\\s*(?:" + unit + ")\\s*(?:se\\s+upar|se\\s+zyada|se\\s+adhik|above|more\\s+than|over)", "i"))
         || text.match(new RegExp("(?:above|more\\s+than|over|minimum|min)\\s*" + NUM + "\\s*(?:" + unit + ")", "i"));
  return m ? Math.round(toNum(m[1]) * mul) : null;
}

function tryUnit(text, unit, mul) {
  const range = matchRange(text, unit, mul); if (range) return range;
  const above = matchAbove(text, unit, mul); if (above != null) return { min: above, max: null };
  const single = matchSingle(text, unit, mul); if (single != null) return { min: null, max: single };
  return null;
}

export function parseBudget(message) {
  const text = message.toLowerCase().replace(/(\d),(?=\d)/g, "$1");
  return tryUnit(text, "lakhs?|lacs?|lakh|lac|l\\b", 100000)
      || tryUnit(text, "hazar|hazaar|thousand|k\\b", 1000)
      || (() => { const m = text.match(/\b(\d{5,})\b(?!\s*(?:ct|carat|karat))/); return m ? { min: null, max: Number(m[1]) } : null; })()
      || null;
}

// ── Filter extraction ─────────────────────────────────────────────────────────

function buildSchema() {
  const props = {};
  for (const f of FILTER_CONFIG) {
    const numOrNull = { type: ["number", "null"] };
    const strOrNull = { type: ["string", "null"] };
    if (f.supportsRange) {
      props[`min_${f.key}`] = f.type === "numeric" ? numOrNull : strOrNull;
      props[`max_${f.key}`] = f.type === "numeric" ? numOrNull : strOrNull;
    } else {
      props[f.key] = strOrNull;
    }
  }
  return { type: "object", properties: props, required: Object.keys(props) };
}

const SCHEMA = buildSchema();

function normalizeEnum(raw, cfg) {
  if (raw == null) return null;
  const lower = String(raw).toLowerCase().trim();
  if (cfg.aliases[lower]) return cfg.aliases[lower];
  return cfg.values.find((v) => v.toLowerCase() === lower) ?? null;
}

function validateEnumRange(raw, cfg) {
  if (raw == null) return null;
  const upper = String(raw).toUpperCase().trim();
  return cfg.values.includes(upper) ? upper : null;
}

function validateFilters(raw) {
  const out = {};
  for (const f of FILTER_CONFIG) {
    if (f.supportsRange) {
      if (f.type === "numeric") {
        const mn = typeof raw[`min_${f.key}`] === "number" ? raw[`min_${f.key}`] : null;
        const mx = typeof raw[`max_${f.key}`] === "number" ? raw[`max_${f.key}`] : null;
        out[`min_${f.key}`] = mn != null && isFinite(mn) && mn >= 0 ? mn : null;
        out[`max_${f.key}`] = mx != null && isFinite(mx) && mx >= 0 ? mx : null;
      } else {
        out[`min_${f.key}`] = validateEnumRange(raw[`min_${f.key}`], f);
        out[`max_${f.key}`] = validateEnumRange(raw[`max_${f.key}`], f);
      }
    } else {
      out[f.key] = f.type === "string"
        ? (typeof raw[f.key] === "string" && raw[f.key].trim() ? raw[f.key].trim() : null)
        : normalizeEnum(raw[f.key], f);
    }
  }
  return out;
}

export async function extractFilters(message) {
  const raw     = await ollamaChatStructured(extractFiltersPrompt, message, SCHEMA);
  const filters = validateFilters(raw);
  const budget  = parseBudget(message);
  if (budget) {
    if (filters.min_price_inr == null && budget.min != null) filters.min_price_inr = budget.min;
    if (filters.max_price_inr == null && budget.max != null) filters.max_price_inr = budget.max;
  }
  return filters;
}

export function hasAnyFilter(filters) {
  return Object.values(filters).some((v) => v != null);
}

// ── Router / classifier ───────────────────────────────────────────────────────

const POLICY_KEYWORDS  = /\b(return|refund|warranty|certificate|delivery|shipping|payment|emi|instal|resize|resizing|policy|wapas|waapas|guarantee|garanti|vapas)\b/i;
const GREETING_RE      = /^\s*(hi|hello|hey|namaste|namaskar|salaam|hola|salam|good\s*(morning|evening|afternoon)|subah|shaam)\b[!?.,\s]*$/i;
const THANKS_RE        = /^\s*(thanks?|thank\s*you|shukriya|dhanyavad|shukriyaa|thx|ty)\b[!?.,\s]*$/i;
const GOODBYE_RE       = /^\s*(bye|goodbye|good\s*bye|alvida|phir\s*milenge|see\s*you|ciao|tata)\b[!?.,\s]*$/i;
const CAPABILITIES_RE  = /\b(kya\s*kar\s*sakte|kya\s*karte|help|madad|capabilities?|features?|aap\s*kya|tum\s*kya|what\s*can\s*you|what\s*do\s*you)\b/i;

const ROUTE_SCHEMA = {
  type: "object",
  properties: { route: { type: "string", enum: ["diamond_search","policy_question","greeting","capabilities","thanks","goodbye","other"] } },
  required: ["route"],
};
const VALID_ROUTES = ["diamond_search","policy_question","greeting","capabilities","thanks","goodbye","other"];

export async function classifyMessage(message) {
  if (!message?.trim()) return "other";
  if (GREETING_RE.test(message))    return "greeting";
  if (THANKS_RE.test(message))      return "thanks";
  if (GOODBYE_RE.test(message))     return "goodbye";
  if (CAPABILITIES_RE.test(message)) return "capabilities";

  const lower      = message.toLowerCase();
  const hasShape   = SHAPES.some((s) => lower.includes(s.toLowerCase()));
  const hasCarat   = /\b(carat|ct|karat|dedh|dhai)\b/i.test(message);
  const hasBudget  = parseBudget(message) !== null;
  const hasColor   = COLOR_GRADES.some((c) => new RegExp(`\\b${c}\\b`).test(message));
  const hasClarity = CLARITY_GRADES.some((c) => lower.includes(c.toLowerCase()));
  const hasCut     = CUT_GRADES.some((c) => lower.includes(c.toLowerCase()));
  const hasLab     = LAB_VALUES.some((l) => lower.includes(l.toLowerCase()));
  const hasPolicy  = POLICY_KEYWORDS.test(message);

  if (!hasPolicy && (hasShape || hasCarat || hasBudget || hasColor || hasClarity || hasCut || hasLab)) return "diamond_search";

  const out = await ollamaChatStructured(routerPrompt, message, ROUTE_SCHEMA);
  return VALID_ROUTES.includes(out.route) ? out.route : "other";
}

// ── Policy answer ─────────────────────────────────────────────────────────────

const HINDI_WORDS  = { ek:1, do:2, teen:3, char:4, chaar:4, paanch:5, panch:5, chhe:6, che:6, saat:7, aath:8, nau:9, das:10 };
const MULTIPLIERS  = [
  { re: /\b(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/gi,             mul: 100000 },
  { re: /\b(\d+(?:\.\d+)?)\s*(?:hazar|hazaar|thousand|k)\b/gi, mul: 1000  },
];

function extractNumbers(text) {
  const nums = new Set();
  let t = text.toLowerCase();
  for (const [word, val] of Object.entries(HINDI_WORDS)) t = t.replace(new RegExp(`\\b${word}\\b`, "g"), String(val));
  for (const { re, mul } of MULTIPLIERS) {
    for (const m of t.matchAll(re)) nums.add(String(Math.round(Number(m[1]) * mul)));
    t = t.replace(re, " ");
  }
  t = t.replace(/(\d),(\d)/g, "$1$2");
  for (const m of t.matchAll(/\b\d+(?:\.\d+)?\b/g)) nums.add(m[0]);
  return nums;
}

function buildAnswerPrompt(context) {
  return `You are a customer support assistant for a diamond jewellery store.
You answer ONLY from the CONTEXT below. The context is the single source of truth.

RULES:
1. Reply in the SAME language as the question (Hinglish, Hindi, or English).
2. If the context does not contain the answer, reply with exactly: "${REFUSAL}" and nothing else.
3. Copy numbers, days, amounts EXACTLY as written. Do not convert or rephrase any number.
4. Never guess or add outside knowledge.
5. Keep it short: 1 to 3 sentences, plain text, no bullet points.

CONTEXT:
${context}`;
}

export async function answerPolicy(db, question, retrieveChunksFn) {
  const rows = await retrieveChunksFn(db, question);
  const good = rows.filter((r) => r.score >= MIN_SCORE);

  if (good.length === 0) {
    return { answer: REFUSAL + " Kripya hamari team se sampark karein.", rows, sources: [], refused: true };
  }

  const context    = good.map((r) => r.content).join("\n\n---\n\n");
  const answer     = await ollamaChat(buildAnswerPrompt(context), question);
  const ansNums    = extractNumbers(answer);
  const ctxNums    = extractNumbers(context);
  const ungrounded = [...ansNums].filter((n) => !ctxNums.has(n));

  if (ungrounded.length > 0) {
    return { answer: REFUSAL + " Kripya hamari team se sampark karein.", rows, sources: [], refused: true };
  }

  return { answer, rows, sources: good.map((r) => r.heading), refused: answer.includes("jaankari mein kuch nahi") };
}

// ── Markdown chunker (used by ingest) ────────────────────────────────────────

export function chunkMarkdown(text, maxChars = 900) {
  const sections = text.split(/^## /m).slice(1);
  const chunks = [];
  for (const section of sections) {
    const [headingLine, ...rest] = section.split("\n");
    const heading = headingLine.trim();
    const paragraphs = rest.join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    let current = "";
    for (const p of paragraphs) {
      if (current && (current + "\n\n" + p).length > maxChars) {
        chunks.push({ heading, content: `${heading}\n${current}` });
        current = p;
      } else {
        current = current ? current + "\n\n" + p : p;
      }
    }
    if (current) chunks.push({ heading, content: `${heading}\n${current}` });
  }
  return chunks;
}

// ── Grounding check (used by eval) ───────────────────────────────────────────

export function findUngroundedNumbers(answer, context) {
  const ansNums = extractNumbers(answer);
  const ctxNums = extractNumbers(context);
  return [...ansNums].filter((n) => !ctxNums.has(n));
}

// ── Answer checker (used by eval) ────────────────────────────────────────────

export function checkAnswer(c, result) {
  if (c.refuse) return result.refused ? [] : [`refuse karna chahiye tha, par jawab diya: "${result.answer}"`];
  if (result.refused) return ["jawab document mein hai, par bot ne refuse kar diya"];
  const text = result.answer.toLowerCase();
  const missing = [];
  for (const options of c.mustContain) {
    if (!options.some((w) => text.includes(w.toLowerCase()))) missing.push(options.join(" / "));
  }
  return missing.map((m) => `jawab mein ye nahi mila: ${m}`);
}
