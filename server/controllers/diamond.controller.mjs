// All controllers for the diamond module
import { getDbClient, getDiamondCount, queryDiamonds, retrieveChunks } from "../services/diamond.service.mjs";
import { extractFilters, answerPolicy, answerGeneral, diamondClarification, diamondSearchOptions } from "../helpers/diamond.helper.mjs";
import { runAgent } from "../helpers/agent.helper.mjs";
import { AI_PROVIDER, ollamaGetModels } from "../utils/ollama.utils.mjs";
import { getSmallTalkReply } from "../../config/messages.mjs";
import {
  CHAT_MODEL,
  EMBED_MODEL,
  GEMINI_EMBED_MODEL,
  GEMINI_MODEL,
  IS_PROD,
} from "../../config/index.mjs";

const SMALLTALK = new Set(["greeting", "capabilities", "thanks", "goodbye"]);

export async function searchDiamonds(req, res) {
  const { message } = req.body;
  if (!message?.trim())     return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const filters = await extractFilters(message);
  if (filters.route !== "diamond_search") {
    return res.json({ provider: AI_PROVIDER, filters, stones: [], note: "Ye diamond se related nahi lag raha. Shape, carat, color ya budget batao." });
  }
  const clarification = diamondClarification(filters, message);
  if (clarification) return res.json({ provider: AI_PROVIDER, filters, stones: [], note: clarification });

  const db = await getDbClient();
  try {
    const stones = await queryDiamonds(db, filters, diamondSearchOptions(filters));
    const note   = stones.length === 0 ? "Koi match nahi mila. Budget ya carat thoda badal ke dekho." : null;
    res.json({ provider: AI_PROVIDER, filters, stones, note });
  } finally {
    await db.end();
  }
}

export async function askPolicy(req, res) {
  const { question } = req.body;
  if (!question?.trim())     return res.status(400).json({ error: "question is required" });
  if (question.length > 300) return res.status(400).json({ error: "question too long (max 300 chars)" });

  const db = await getDbClient();
  try {
    const { answer, rows, sources, refused } = await answerPolicy(db, question, retrieveChunks);
    res.json({ provider: AI_PROVIDER, answer, sources, chunks: rows, refused });
  } finally {
    await db.end();
  }
}

export async function handleChat(req, res) {
  const { message, history = [] } = req.body;
  if (typeof message !== "string" || !message.trim()) return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });
  if (!Array.isArray(history) || history.length > 8 || history.length % 2 !== 0 || history.some((entry, index) =>
    !entry || entry.role !== (index % 2 === 0 ? "user" : "assistant") ||
    typeof entry.content !== "string" || !entry.content.trim() || entry.content.length > 2000
  )) return res.status(400).json({ error: "invalid chat history" });

  const filters = await extractFilters(message, history);
  const route = filters.route;

  if (SMALLTALK.has(route)) {
    return res.json({ provider: AI_PROVIDER, route, reply: getSmallTalkReply(route, message), stones: null, filters: null, sources: null, chunks: null });
  }

  if (route === "diamond_search") {
    const clarification = diamondClarification(filters, message);
    if (clarification) return res.json({ provider: AI_PROVIDER, route, reply: clarification, stones: null, filters: null, sources: null, chunks: null });
    const db = await getDbClient();
    try {
      const stones = await queryDiamonds(db, filters, diamondSearchOptions(filters));
      const reply  = stones.length === 0 ? "Koi match nahi mila. Budget ya carat thoda badal ke dekho." : `${stones.length} diamond mile.`;
      return res.json({ provider: AI_PROVIDER, route, reply, stones, filters, sources: null, chunks: null });
    } finally { await db.end(); }
  }

  if (route === "policy_question") {
    const db = await getDbClient();
    try {
      const { answer, rows, sources } = await answerPolicy(db, message, retrieveChunks);
      return res.json({ provider: AI_PROVIDER, route, reply: answer, stones: null, filters: null, sources, chunks: rows.map((r) => ({ heading: r.heading, score: r.score })) });
    } finally { await db.end(); }
  }

  if (route === "other") {
    const reply = await answerGeneral(message, history);
    return res.json({ provider: AI_PROVIDER, route, reply, stones: null, filters: null, sources: null, chunks: null });
  }
  throw new Error(`Invalid message route: ${route}`);
}

export async function handleAgent(req, res) {
  const { message } = req.body;
  if (!message?.trim())     return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const { steps, finalAnswer } = await runAgent(message);
  res.json({ provider: AI_PROVIDER, steps, finalAnswer });
}

export async function checkHealth(_req, res) {
  const status = {
    node: process.versions.node,
    provider: AI_PROVIDER,
    ai: false,
    models: {},
    database: false,
  };

  try {
    const names = await ollamaGetModels();
    status.ai = true;
    if (IS_PROD) {
      status.models[GEMINI_MODEL] = names.includes(GEMINI_MODEL);
      status.models[GEMINI_EMBED_MODEL] = names.includes(GEMINI_EMBED_MODEL);
    } else {
      status.models[CHAT_MODEL] = names.includes(CHAT_MODEL + ":latest");
      status.models[EMBED_MODEL] = names.includes(EMBED_MODEL + ":latest");
    }
  } catch (error) {
    status.aiError = error.message;
  }

  const db = await getDiamondCount();
  if (db.ok) { status.database = true; status.diamondCount = db.count; }

  res.status(status.ai && status.database ? 200 : 503).json(status);
}
