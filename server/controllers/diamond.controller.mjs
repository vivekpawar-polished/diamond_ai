// All controllers for the diamond module
import { getDbClient, getDiamondCount, queryDiamonds, retrieveChunks } from "../services/diamond.service.mjs";
import { extractFilters, hasAnyFilter, classifyMessage, answerPolicy } from "../helpers/diamond.helper.mjs";
import { runAgent } from "../helpers/agent.helper.mjs";
import { ollamaGetModels } from "../utils/ollama.utils.mjs";
import { getSmallTalkReply } from "../../config/messages.mjs";
import { CHAT_MODEL, EMBED_MODEL } from "../../config/index.mjs";

const SMALLTALK = new Set(["greeting", "capabilities", "thanks", "goodbye", "other"]);

export async function searchDiamonds(req, res) {
  const { message } = req.body;
  if (!message?.trim())     return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const filters = await extractFilters(message);
  if (!hasAnyFilter(filters)) {
    return res.json({ filters, stones: [], note: "Ye diamond se related nahi lag raha. Shape, carat, color ya budget batao." });
  }

  const db = await getDbClient();
  try {
    const stones = await queryDiamonds(db, filters);
    const note   = stones.length === 0 ? "Koi match nahi mila. Budget ya carat thoda badal ke dekho." : null;
    res.json({ filters, stones, note });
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
    res.json({ answer, sources, chunks: rows, refused });
  } finally {
    await db.end();
  }
}

export async function handleChat(req, res) {
  const { message } = req.body;
  if (!message?.trim())     return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const route = await classifyMessage(message);

  if (SMALLTALK.has(route)) {
    return res.json({ route, reply: getSmallTalkReply(route, message), stones: null, filters: null, sources: null, chunks: null });
  }

  if (route === "diamond_search") {
    const filters = await extractFilters(message);
    if (!hasAnyFilter(filters)) {
      return res.json({ route, reply: "Ye diamond se related nahi lag raha. Shape, carat, color ya budget batao.", stones: null, filters, sources: null, chunks: null });
    }
    const db = await getDbClient();
    try {
      const stones = await queryDiamonds(db, filters);
      const reply  = stones.length === 0 ? "Koi match nahi mila. Budget ya carat thoda badal ke dekho." : `${stones.length} diamond mile.`;
      return res.json({ route, reply, stones, filters, sources: null, chunks: null });
    } finally { await db.end(); }
  }

  if (route === "policy_question") {
    const db = await getDbClient();
    try {
      const { answer, rows, sources } = await answerPolicy(db, message, retrieveChunks);
      return res.json({ route, reply: answer, stones: null, filters: null, sources, chunks: rows.map((r) => ({ heading: r.heading, score: r.score })) });
    } finally { await db.end(); }
  }
}

export async function handleAgent(req, res) {
  const { message } = req.body;
  if (!message?.trim())     return res.status(400).json({ error: "message is required" });
  if (message.length > 300) return res.status(400).json({ error: "message too long (max 300 chars)" });

  const { steps, finalAnswer } = await runAgent(message);
  res.json({ steps, finalAnswer });
}

export async function checkHealth(_req, res) {
  const status = { node: process.versions.node, ollama: false, models: {}, database: false };

  try {
    const names = await ollamaGetModels();
    status.ollama = true;
    status.models[CHAT_MODEL]  = names.includes(CHAT_MODEL  + ":latest");
    status.models[EMBED_MODEL] = names.includes(EMBED_MODEL + ":latest");
  } catch {}

  const db = await getDiamondCount();
  if (db.ok) { status.database = true; status.diamondCount = db.count; }

  res.status(status.ollama && status.database ? 200 : 503).json(status);
}
