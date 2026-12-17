// Agent loop: structured JSON decisions -> tool calls -> final answer
import { OLLAMA_URL, AGENT_MODEL } from "../../../config/index.mjs";
import { agentPrompt } from "../../prompts/agent-prompt.mjs";
import { agentFinalPrompt } from "../../prompts/agent-final-prompt.mjs";
import { TOOLS } from "./tools.mjs";
import { findUngroundedNumbers } from "../policy-rag/grounding.mjs";
import { REFUSAL } from "../policy-rag/answer.mjs";

const MAX_STEPS = 4;

const actionSchema = {
  type: "object",
  properties: {
    action: { type: "string", enum: ["call_tool", "finish"] },
    tool:   { type: "string" },
    args:   { type: "object" },
  },
  required: ["action"],
};

async function llmDecide(messages) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      model: AGENT_MODEL,
      stream: false,
      format: actionSchema,
      options: { temperature: 0 },
      messages,
    }),
  });
  const data = await res.json();
  return JSON.parse(data.message.content);
}

async function llmFinalize(userMessage, toolResults) {
  const summary = toolResults
    .map((r, i) => `Tool ${i + 1} (${r.tool}):\n${JSON.stringify(r.result, null, 2)}`)
    .join("\n\n");

  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      model: AGENT_MODEL,
      stream: false,
      options: { temperature: 0 },
      messages: [
        { role: "system", content: agentFinalPrompt },
        { role: "user",   content: `Customer message: ${userMessage}\n\nTool results:\n${summary}` },
      ],
    }),
  });
  const data = await res.json();
  return data.message.content;
}

// Returns { steps, finalAnswer }
// steps = [{ tool, args, result }]  (empty if agent finishes immediately)
export async function runAgent(userMessage) {
  const steps = [];
  const seen  = new Set(); // duplicate-call guard: "tool:argsJSON"

  // Conversation history for the loop
  const messages = [
    { role: "system", content: agentPrompt },
    { role: "user",   content: userMessage },
  ];

  for (let i = 0; i < MAX_STEPS; i++) {
    let decision;
    try {
      decision = await llmDecide(messages);
    } catch {
      steps.push({ error: "invalid JSON from model", step: i + 1 });
      break;
    }

    if (!decision?.action) {
      steps.push({ error: "missing action field", step: i + 1 });
      break;
    }

    if (decision.action === "finish") break;

    if (decision.action !== "call_tool") {
      steps.push({ error: `unknown action: ${decision.action}`, step: i + 1 });
      break;
    }

    const toolName = decision.tool;
    if (!TOOLS[toolName]) {
      steps.push({ error: `unknown tool: ${toolName}`, step: i + 1 });
      break;
    }

    // Duplicate-call guard
    const callKey = `${toolName}:${JSON.stringify(decision.args ?? {})}`;
    if (seen.has(callKey)) {
      steps.push({ error: `duplicate call blocked: ${toolName}`, step: i + 1 });
      break;
    }
    seen.add(callKey);

    // Run the tool
    const result = await TOOLS[toolName].run(decision.args ?? {});
    steps.push({ tool: toolName, args: decision.args, result });

    // Feed result back into conversation
    messages.push({ role: "assistant", content: JSON.stringify(decision) });
    messages.push({ role: "user",      content: `Tool result: ${JSON.stringify(result)}` });
  }

  // Final answer synthesis
  const toolSteps = steps.filter((s) => s.tool);
  let finalAnswer;

  if (toolSteps.length === 0) {
    // Agent finished without calling any tool — off-topic message
    finalAnswer = "Main sirf diamonds dhundhne mein aur store policies ke baare mein help kar sakta hoon.";
  } else {
    finalAnswer = await llmFinalize(userMessage, toolSteps);

    // Grounding check on final answer
    const combinedContext = toolSteps.map((s) => JSON.stringify(s.result)).join(" ");
    const ungrounded = findUngroundedNumbers(finalAnswer, combinedContext);
    if (ungrounded.length > 0) {
      finalAnswer = REFUSAL + " Kripya hamari team se sampark karein.";
      steps.push({ error: `grounding check failed: invented numbers ${JSON.stringify(ungrounded)}` });
    }
  }

  return { steps, finalAnswer };
}

// --- Test hooks (used by eval agent unit tests, no Ollama/DB) ---

async function _loopWithFakeDecide(userMessage, fakeDecide) {
  const steps = [];
  const seen  = new Set();
  const messages = [
    { role: "system", content: agentPrompt },
    { role: "user",   content: userMessage },
  ];
  for (let i = 0; i < MAX_STEPS; i++) {
    let decision;
    try { decision = await fakeDecide(messages); }
    catch { steps.push({ error: "invalid JSON from model", step: i + 1 }); break; }
    if (!decision?.action) { steps.push({ error: "missing action field", step: i + 1 }); break; }
    if (decision.action === "finish") break;
    if (decision.action !== "call_tool") { steps.push({ error: `unknown action: ${decision.action}`, step: i + 1 }); break; }
    const toolName = decision.tool;
    if (!TOOLS[toolName]) { steps.push({ error: `unknown tool: ${toolName}`, step: i + 1 }); break; }
    const callKey = `${toolName}:${JSON.stringify(decision.args ?? {})}`;
    if (seen.has(callKey)) { steps.push({ error: `duplicate call blocked: ${toolName}`, step: i + 1 }); break; }
    seen.add(callKey);
    const result = await TOOLS[toolName].run(decision.args ?? {});
    steps.push({ tool: toolName, args: decision.args, result });
    messages.push({ role: "assistant", content: JSON.stringify(decision) });
    messages.push({ role: "user",      content: `Tool result: ${JSON.stringify(result)}` });
  }
  return { steps, finalAnswer: "" };
}

// Always calls search_diamonds 5 times -> should stop at MAX_STEPS
export async function testMaxSteps() {
  const fakeSearch = { run: async () => ({ stones: [] }) };
  const origSearch = TOOLS.search_diamonds;
  TOOLS.search_diamonds = fakeSearch;
  const { steps } = await _loopWithFakeDecide("test", async () => ({
    action: "call_tool", tool: "search_diamonds", args: { message: `msg${Math.random()}` },
  }));
  TOOLS.search_diamonds = origSearch;
  return steps;
}

// Calls search_diamonds twice with identical args -> second should be blocked
export async function testDuplicateBlock() {
  let callCount = 0;
  const fakeSearch = { run: async () => ({ stones: [] }) };
  const origSearch = TOOLS.search_diamonds;
  TOOLS.search_diamonds = fakeSearch;
  const { steps } = await _loopWithFakeDecide("test", async () => {
    callCount++;
    if (callCount <= 2) return { action: "call_tool", tool: "search_diamonds", args: { message: "same" } };
    return { action: "finish" };
  });
  TOOLS.search_diamonds = origSearch;
  return steps;
}

// Returns invalid JSON (throws on parse) -> should stop gracefully
export async function testInvalidJson() {
  const { steps } = await _loopWithFakeDecide("test", async () => {
    throw new SyntaxError("Unexpected token");
  });
  return steps;
}

// Returns unknown tool name -> should stop gracefully
export async function testUnknownTool() {
  const { steps } = await _loopWithFakeDecide("test", async () => ({
    action: "call_tool", tool: "nonexistent_tool", args: {},
  }));
  return steps;
}
