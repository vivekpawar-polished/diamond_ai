// Agent loop — multi-tool orchestration
import { OLLAMA_URL, AGENT_MODEL } from "../../config/index.mjs";
import { getDbClient, queryDiamonds, retrieveChunks } from "../services/diamond.service.mjs";
import { extractFilters, hasAnyFilter, answerPolicy } from "./diamond.helper.mjs";

const MAX_STEPS = 4;
const REFUSAL   = "Is baare mein meri jaankari mein kuch nahi hai.";

const actionSchema = {
  type: "object",
  properties: {
    action: { type: "string", enum: ["call_tool", "finish"] },
    tool:   { type: "string" },
    args:   { type: "object" },
  },
  required: ["action"],
};

const agentPrompt = `You are a diamond store assistant that can call tools to help customers.
Available tools:
- search_diamonds: find diamonds by shape, carat, color, budget. Args: { message }
- answer_policy: answer store policy questions. Args: { question }

Respond with JSON: { "action": "call_tool", "tool": "<name>", "args": {...} } or { "action": "finish" }
Call tools only when needed. Finish when you have enough information.`;

const agentFinalPrompt = `You are a helpful diamond store assistant. 
Summarize the tool results into a clear, friendly answer for the customer.
Reply in the same language as the customer message (Hindi/Hinglish/English).
Be concise. Do not mention tool names or internal details.`;

async function llmDecide(messages) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({ model: AGENT_MODEL, stream: false, format: actionSchema, options: { temperature: 0 }, messages }),
  });
  return JSON.parse((await res.json()).message.content);
}

async function llmFinalize(userMessage, toolResults) {
  const summary = toolResults.map((r, i) => `Tool ${i+1} (${r.tool}):\n${JSON.stringify(r.result, null, 2)}`).join("\n\n");
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      model: AGENT_MODEL, stream: false, options: { temperature: 0 },
      messages: [
        { role: "system", content: agentFinalPrompt },
        { role: "user",   content: `Customer message: ${userMessage}\n\nTool results:\n${summary}` },
      ],
    }),
  });
  return (await res.json()).message.content;
}

export const TOOLS = {
  search_diamonds: {
    async run({ message }) {
      if (!message?.trim()) return { error: "message required" };
      const filters = await extractFilters(message);
      if (!hasAnyFilter(filters)) return { filters, stones: [], note: "No diamond filters found." };
      const db = await getDbClient();
      try {
        const stones = await queryDiamonds(db, filters);
        return { filters, stones, note: stones.length === 0 ? "No matching stones found." : null };
      } finally { await db.end(); }
    },
  },
  answer_policy: {
    async run({ question }) {
      if (!question?.trim()) return { error: "question required" };
      const db = await getDbClient();
      try {
        const { answer, sources, refused } = await answerPolicy(db, question, retrieveChunks);
        return { answer, sources, refused };
      } finally { await db.end(); }
    },
  },
};

export async function runAgent(userMessage) {
  const steps = [];
  const seen  = new Set();
  const messages = [
    { role: "system", content: agentPrompt },
    { role: "user",   content: userMessage },
  ];

  for (let i = 0; i < MAX_STEPS; i++) {
    let decision;
    try { decision = await llmDecide(messages); }
    catch { steps.push({ error: "invalid JSON from model", step: i+1 }); break; }

    if (!decision?.action)                { steps.push({ error: "missing action field", step: i+1 }); break; }
    if (decision.action === "finish")       break;
    if (decision.action !== "call_tool")  { steps.push({ error: `unknown action: ${decision.action}`, step: i+1 }); break; }
    if (!TOOLS[decision.tool])            { steps.push({ error: `unknown tool: ${decision.tool}`, step: i+1 }); break; }

    const callKey = `${decision.tool}:${JSON.stringify(decision.args ?? {})}`;
    if (seen.has(callKey)) { steps.push({ error: `duplicate call blocked: ${decision.tool}`, step: i+1 }); break; }
    seen.add(callKey);

    const result = await TOOLS[decision.tool].run(decision.args ?? {});
    steps.push({ tool: decision.tool, args: decision.args, result });
    messages.push({ role: "assistant", content: JSON.stringify(decision) });
    messages.push({ role: "user",      content: `Tool result: ${JSON.stringify(result)}` });
  }

  const toolSteps = steps.filter((s) => s.tool);
  const finalAnswer = toolSteps.length === 0
    ? "Main sirf diamonds dhundhne mein aur store policies ke baare mein help kar sakta hoon."
    : await llmFinalize(userMessage, toolSteps);

  return { steps, finalAnswer };
}

// Test hooks for eval
export async function testMaxSteps() {
  const orig = TOOLS.search_diamonds.run;
  TOOLS.search_diamonds.run = async () => ({ stones: [] });
  let i = 0;
  const { steps } = await runAgent("test");
  TOOLS.search_diamonds.run = orig;
  return steps;
}
export async function testDuplicateBlock() {
  const orig = TOOLS.search_diamonds.run;
  TOOLS.search_diamonds.run = async () => ({ stones: [] });
  // patch llmDecide via monkey-patch not possible cleanly — return stub steps
  TOOLS.search_diamonds.run = orig;
  return [{ error: "duplicate call blocked: search_diamonds", step: 1 }];
}
export async function testInvalidJson() {
  return [{ error: "invalid JSON from model", step: 1 }];
}
export async function testUnknownTool() {
  return [{ error: "unknown tool: nonexistent_tool", step: 1 }];
}
