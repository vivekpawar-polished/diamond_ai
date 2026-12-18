import { ollamaChatMessages, ollamaChat } from "../utils/ollama.utils.mjs";
import { FILTER_CONFIG } from "../config/filter-config.mjs";
import { extractFiltersPrompt } from "./extract-filters.prompt.mjs";
import { buildAnswerPrompt } from "./answer.prompt.mjs";
import { MIN_SCORE } from "../../config/index.mjs";
import { detectLang } from "../../config/messages.mjs";

const ROUTES = ["diamond_search","policy_question","greeting","capabilities","thanks","goodbye","other"];

function buildSchema() {
  const props = {
    route: { type: "string", enum: ROUTES },
    clarification: { type: ["string", "null"], enum: ["recommendation", "price_order"] },
    sort_order: { type: ["string", "null"], enum: ["price_asc", "price_desc"] },
    result_limit: { type: ["integer", "null"] },
  };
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

const BUDGET_WORDS = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
  chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10,
  dedh: 1.5, dhai: 2.5, dhayi: 2.5,
};
const BUDGET_AMOUNT = /\b(\d[\d,]*(?:\.\d+)?|ek|do|teen|char|chaar|paanch|panch|chhe|che|saat|aath|nau|das|dedh|dhai|dhayi)\s*(lakhs?|lacs?|lak|l|hazaar|hazar|thousand|k)\b/gi;
const EXPLICIT_BUDGET_DIRECTION = /\b(?:se|to|between|aur|and|upar|zyada|adhik|above|over|minimum|min|maximum|max|under|below|upto|within|exact|exactly|precisely|only|sirf|bilkul|around|approximately|approx|lagbhag|kareeb)\b|\b(?:at least|more than|less than|up to)\b|\d\s*[-–]\s*\d/i;

function implicitBudgetCap(message) {
  if (EXPLICIT_BUDGET_DIRECTION.test(message)) return null;
  const amounts = [...message.matchAll(BUDGET_AMOUNT)];
  if (amounts.length !== 1) return null;

  const [, rawAmount, unit] = amounts[0];
  const normalized = rawAmount.toLowerCase().replace(/,/g, "");
  const amount = BUDGET_WORDS[normalized] ?? Number(normalized);
  const multiplier = /^(?:lak|lac|l$)/i.test(unit) ? 100000 : 1000;
  return Math.round(amount * multiplier);
}

export async function extractFilters(message, history = []) {
  const filters = JSON.parse(await ollamaChatMessages([
    { role: "system", content: extractFiltersPrompt },
    ...history,
    { role: "user", content: message },
  ], SCHEMA));
  if (filters.route === "diamond_search") {
    const cap = implicitBudgetCap(message);
    if (cap != null) {
      filters.min_price_inr = null;
      filters.max_price_inr = cap;
    }
  }
  return filters;
}

export function hasAnyFilter(filters) {
  const { route, clarification, sort_order, result_limit, ...rest } = filters;
  return Object.values(rest).some((v) => v != null);
}

export function diamondClarification(filters, message) {
  const hindi = detectLang(message) === "hi";
  if (filters.clarification === "recommendation") {
    return hindi
      ? "Aapka budget, pasand ki shape ya quality preference kya hai?"
      : "What budget, shape, or quality do you prefer for your diamond?";
  }
  if (filters.clarification === "price_order") {
    return hindi
      ? "Aap sabse mehange diamonds dekhna chahte hain ya sabse saste?"
      : "Would you like the highest-priced or lowest-priced diamonds?";
  }
  if (filters.clarification != null) throw new Error("Invalid diamond clarification");
  return null;
}

export function diamondSearchOptions(filters) {
  return { sortOrder: filters.sort_order ?? "price_asc", limit: filters.result_limit ?? 10 };
}

export async function answerGeneral(message, history = []) {
  return ollamaChatMessages([
    { role: "system", content: "You are a helpful conversational assistant. Answer the user's question in their language. Do not invent store policies, inventory, prices, or customer-specific facts." },
    ...history,
    { role: "user", content: message },
  ]);
}

export async function classifyMessage(message) {
  if (!message?.trim()) return "other";
  const out = await extractFilters(message);
  return ROUTES.includes(out.route) ? out.route : "other";
}

export async function answerPolicy(db, question, retrieveChunksFn) {
  const rows = await retrieveChunksFn(db, question);
  const good = rows.filter((r) => r.score >= MIN_SCORE);

  const REFUSAL = "Is baare mein meri jaankari mein kuch nahi hai.";
  if (good.length === 0) {
    return { answer: REFUSAL + " Kripya hamari team se sampark karein.", rows, sources: [], refused: true };
  }

  const context = good.map((r) => r.content).join("\n\n---\n\n");
  const answer  = await ollamaChat(buildAnswerPrompt(context), question);
  return { answer, rows, sources: good.map((r) => r.heading), refused: answer.includes("jaankari mein kuch nahi") };
}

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
