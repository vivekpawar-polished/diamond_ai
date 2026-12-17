// All eval sub-commands: extraction, sql, retrieval, answers, grounding, router, agent
import { readFileSync } from "node:fs";
import { connect, searchDiamonds } from "../services/database.mjs";
import { extractFilters } from "../features/diamond-search/extract-filters.mjs";
import { ruleViolations, expectedIds } from "../features/diamond-search/search-query.mjs";
import { retrieve } from "../features/policy-rag/retrieve.mjs";
import { answerQuestion, checkAnswer } from "../features/policy-rag/answer.mjs";
import { findUngroundedNumbers } from "../features/policy-rag/grounding.mjs";
import { classify } from "../features/router/classify.mjs";
import { runAgent } from "../features/agent/agent.mjs";
import { TOOLS } from "../features/agent/tools.mjs";
import { MESSAGES, detectLang, getSmallTalkReply } from "../../config/messages.mjs";
import { MIN_SCORE } from "../../config/index.mjs";

const casesPath  = (f) => new URL(`../../tests/cases/${f}`, import.meta.url);
const readCases  = (f) => JSON.parse(readFileSync(casesPath(f), "utf8"));

export async function runEval(sub) {
  switch (sub) {
    case "extraction": return evalExtraction();
    case "sql":        return evalSql();
    case "retrieval":  return evalRetrieval();
    case "answers":    return evalAnswers();
    case "grounding":  return evalGrounding();
    case "router":     return evalRouter();
    case "agent":      return evalAgent();
    default:
      console.log("Unknown eval sub-command. Use: extraction | sql | retrieval | answers | grounding | router | agent");
      process.exitCode = 1;
  }
}

async function evalExtraction() {
  const cases  = readCases("cases.json");
  const fields = ["shape", "carat", "budget_inr"];
  let passed = 0;
  const fieldOk = { shape: 0, carat: 0, budget_inr: 0 };

  for (const [i, c] of cases.entries()) {
    let got;
    try { got = await extractFilters(c.message); }
    catch (e) { got = { error: e.message }; }

    const wrong = fields.filter((f) => got[f] !== c.expected[f]);
    for (const f of fields) if (!wrong.includes(f)) fieldOk[f]++;
    if (wrong.length === 0) {
      passed++;
      console.log(`PASS ${String(i + 1).padStart(2)}  ${c.message}`);
    } else {
      console.log(`FAIL ${String(i + 1).padStart(2)}  ${c.message}`);
      for (const f of wrong)
        console.log(`        ${f}: expected ${JSON.stringify(c.expected[f])}, got ${JSON.stringify(got.error ?? got[f])}`);
    }
  }
  console.log(`\nScore: ${passed}/${cases.length} cases poori tarah sahi`);
  console.log(fields.map((f) => `${f} ${fieldOk[f]}/${cases.length}`).join("  |  "));
}

async function evalSql() {
  const filterCases = [
    { shape: "oval",    carat: 1.5, budget_inr: 300000 },
    { shape: "round",   carat: null, budget_inr: null },
    { shape: "oval",    carat: null, budget_inr: 500000 },
    { shape: null,      carat: null, budget_inr: 200000 },
    { shape: "emerald", carat: 2,   budget_inr: null },
    { shape: "cushion", carat: 1.5, budget_inr: 300000 },
    { shape: null,      carat: 1,   budget_inr: null },
    { shape: "pear",    carat: 5,   budget_inr: null },
  ];

  const db = await connect();
  try {
    const all = (await db.query("SELECT id, shape, carat::float AS carat, price_inr FROM diamonds")).rows;
    let fails = 0;
    for (const f of filterCases) {
      const rows   = await searchDiamonds(db, f);
      const bad    = ruleViolations(f, rows);
      const want   = expectedIds(f, all);
      const got    = rows.map((r) => r.id);
      const missOk = JSON.stringify(want) === JSON.stringify(got);
      const ok     = bad.length === 0 && missOk;
      if (!ok) fails++;
      console.log(`${ok ? "PASS" : "FAIL"}  ${JSON.stringify(f)}  -> ${got.length} stones`);
      for (const b of bad) console.log("        RULE:", b);
      if (!missOk) console.log(`        MISS: expected ids ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
    }
    console.log(`\n${filterCases.length - fails}/${filterCases.length} search checks sahi`);
    process.exitCode = fails ? 1 : 0;
  } finally {
    await db.end();
  }
}

async function evalRetrieval() {
  const cases     = readCases("rag-cases.json");
  const db        = await connect();
  let passed      = 0;
  const posScores = [];
  const negScores = [];

  try {
    for (const c of cases) {
      const [top] = await retrieve(db, c.question, 3);
      if (c.expected) {
        posScores.push(top.score);
        const ok = top.heading === c.expected && top.score >= MIN_SCORE;
        if (ok) passed++;
        console.log(`${ok ? "PASS" : "FAIL"}  ${top.score.toFixed(3)}  ${c.question}`);
        if (!ok) console.log(`        expected "${c.expected}" (>= ${MIN_SCORE}), got "${top.heading}"`);
      } else {
        negScores.push(top.score);
        console.log(`INFO  ${top.score.toFixed(3)}  ${c.question}   (document mein jawab nahi; top: ${top.heading})`);
      }
    }
  } finally {
    await db.end();
  }

  console.log(`\nSearch score: ${passed}/${posScores.length} jawab-wale sawaal sahi`);
  console.log(`Jawab-wale sawaalon ka sabse kam score: ${Math.min(...posScores).toFixed(3)}   (MIN_SCORE ${MIN_SCORE} isse neeche hona chahiye)`);
  console.log(`Bina-jawab sawaalon ka sabse zyada score: ${Math.max(...negScores).toFixed(3)}   (inhe LLM refuse karega)`);
}

async function evalAnswers() {
  const cases = readCases("answer-cases.json");
  const db    = await connect();
  let passed  = 0;
  try {
    for (const c of cases) {
      const result   = await answerQuestion(db, c.question);
      const problems = checkAnswer(c, result);
      if (problems.length === 0) passed++;
      console.log(`${problems.length === 0 ? "PASS" : "FAIL"}  ${c.question}`);
      for (const p of problems) console.log(`        ${p}`);
      if (problems.length) console.log(`        jawab: ${result.answer.replace(/\s+/g, " ")}`);
    }
  } finally {
    await db.end();
  }
  console.log(`\nScore: ${passed}/${cases.length}`);
}

function evalGrounding() {
  // Runs without Ollama or DB — pure unit tests for grounding.mjs
  const tests = [
    {
      label: '"10 lakh" answer vs context with "2 lakh" -> ungrounded ["10"]',
      answer:  "Orders above 10 lakh mein 30% advance dena hota hai.",
      context: "2 lakh se upar ke orders mein 30 percent advance dena hota hai.",
      expectUngrounded: ["1000000"],
    },
    {
      label: '"30 percent" in both -> no problem',
      answer:  "30 percent advance dena hota hai.",
      context: "30 percent advance dena hota hai.",
      expectUngrounded: [],
    },
    {
      label: '"1,500 rupaye" vs "1500 rupaye" -> no problem',
      answer:  "Resizing ka charge 1,500 rupaye hai.",
      context: "resizing ka charge 1500 rupaye hai.",
      expectUngrounded: [],
    },
    {
      label: '"do lakh" vs "2 lakh" -> no problem',
      answer:  "Do lakh se upar ke orders mein advance dena hota hai.",
      context: "2 lakh se upar ke orders mein advance dena hota hai.",
      expectUngrounded: [],
    },
    {
      label: "answer with no numbers -> no problem",
      answer:  "Haan, delivery free hai.",
      context: "Delivery India mein free hai.",
      expectUngrounded: [],
    },
  ];

  let passed = 0;
  for (const t of tests) {
    const got = findUngroundedNumbers(t.answer, t.context);
    const ok  = JSON.stringify(got.sort()) === JSON.stringify(t.expectUngrounded.sort());
    if (ok) passed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${t.label}`);
    if (!ok) console.log(`        expected ${JSON.stringify(t.expectUngrounded)}, got ${JSON.stringify(got)}`);
  }
  console.log(`\nScore: ${passed}/${tests.length}`);
  process.exitCode = passed < tests.length ? 1 : 0;
}

async function evalRouter() {
  // --- Unit tests (no Ollama/DB) for messages.mjs ---
  console.log("--- Unit tests (no Ollama/DB) ---");
  const unitTests = [
    { label: 'route "other" (en) returns other text',      fn: () => getSmallTalkReply("other", "what is the weather?"),  contains: "Sorry" },
    { label: 'route "other" (hi) returns other text',      fn: () => getSmallTalkReply("other", "aaj ka mausam kaisa hai"), contains: "madad nahi" },
    { label: 'greeting (hi) returns namaste text',         fn: () => getSmallTalkReply("greeting", "namaste"),             contains: "Namaste" },
    { label: 'greeting (en) returns hello text',           fn: () => getSmallTalkReply("greeting", "hello"),               contains: "Hello" },
    { label: 'thanks (hi) returns swagat text',            fn: () => getSmallTalkReply("thanks", "shukriya"),              contains: "swagat" },
    { label: 'thanks (en) returns welcome text',           fn: () => getSmallTalkReply("thanks", "thank you"),             contains: "welcome" },
    { label: 'goodbye (hi) returns dhanyavad text',        fn: () => getSmallTalkReply("goodbye", "alvida"),               contains: "Dhanyavad" },
    { label: 'goodbye (en) returns thank you text',        fn: () => getSmallTalkReply("goodbye", "bye"),                  contains: "Thank you" },
    { label: 'detectLang: hinglish -> hi',                 fn: () => detectLang("return policy kya hai?"),                 contains: "hi" },
    { label: 'detectLang: english -> en',                  fn: () => detectLang("What is the return policy?"),             contains: "en" },
  ];
  let unitPassed = 0;
  for (const t of unitTests) {
    const result = t.fn();
    const ok = result.includes(t.contains);
    if (ok) unitPassed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${t.label}`);
    if (!ok) console.log(`        expected to contain "${t.contains}", got: ${result.slice(0, 80)}`);
  }
  console.log(`Unit: ${unitPassed}/${unitTests.length}\n`);

  // --- LLM router tests ---
  console.log("--- LLM router tests ---");
  const cases = readCases("router-cases.json");
  let passed = 0;
  for (const [i, c] of cases.entries()) {
    let got;
    try { got = await classify(c.message); }
    catch (e) { got = `ERROR: ${e.message}`; }
    const ok = got === c.expected;
    if (ok) passed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${String(i + 1).padStart(2)}  [${got.padEnd(16)}]  ${c.message}`);
  }
  console.log(`\nLLM router: ${passed}/${cases.length}`);
  process.exitCode = (unitPassed < unitTests.length || passed < cases.length) ? 1 : 0;
}

async function evalAgent() {
  // --- Unit tests (no Ollama/DB) using a fake model ---
  console.log("--- Unit tests (no Ollama/DB) ---");
  const unitResults = await runAgentUnitTests();
  const unitPassed  = unitResults.filter((r) => r.ok).length;
  for (const r of unitResults) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.label}`);
    if (!r.ok) console.log(`        ${r.detail}`);
  }
  console.log(`Unit: ${unitPassed}/${unitResults.length}\n`);

  // --- Integration tests (needs Ollama + DB) ---
  console.log("--- Integration tests ---");
  const cases     = readCases("agent-cases.json");
  let passed      = 0;
  let totalSteps  = 0;

  for (const [i, c] of cases.entries()) {
    let toolsUsed, stepCount;
    try {
      const { steps } = await runAgent(c.message);
      toolsUsed  = steps.filter((s) => s.tool).map((s) => s.tool);
      stepCount  = steps.filter((s) => s.tool).length;
    } catch (e) {
      toolsUsed = [`ERROR: ${e.message}`];
      stepCount = 0;
    }
    totalSteps += stepCount;
    const ok = JSON.stringify(toolsUsed) === JSON.stringify(c.expectedTools);
    if (ok) passed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${String(i + 1).padStart(2)}  ${c.message}`);
    if (!ok) console.log(`        expected ${JSON.stringify(c.expectedTools)}, got ${JSON.stringify(toolsUsed)}`);
  }

  const avg = cases.length ? (totalSteps / cases.length).toFixed(1) : 0;
  console.log(`\nIntegration: ${passed}/${cases.length}  |  avg steps: ${avg}`);
  process.exitCode = (unitPassed < unitResults.length || passed < cases.length) ? 1 : 0;
}

// Unit tests for agent loop safety — uses fake model, no Ollama/DB
async function runAgentUnitTests() {
  const results = [];
  const check   = (label, ok, detail = "") => results.push({ label, ok, detail });

  // Test 1: max-steps limit
  {
    const { testMaxSteps } = await import("../features/agent/agent.mjs");
    const steps = await testMaxSteps();
    const toolCalls = steps.filter((s) => s.tool).length;
    check("max-steps: stops after 4 tool calls", toolCalls <= 4, `got ${toolCalls} tool calls`);
  }

  // Test 2: duplicate call blocking
  {
    const { testDuplicateBlock } = await import("../features/agent/agent.mjs");
    const steps = await testDuplicateBlock();
    const errors = steps.filter((s) => s.error?.includes("duplicate"));
    check("duplicate-call: blocked on second identical call", errors.length > 0, "no duplicate block found");
  }

  // Test 3: invalid JSON handling
  {
    const { testInvalidJson } = await import("../features/agent/agent.mjs");
    const steps = await testInvalidJson();
    const errors = steps.filter((s) => s.error?.includes("invalid JSON") || s.error?.includes("JSON"));
    check("invalid-json: stops gracefully", errors.length > 0, "no invalid JSON error found");
  }

  // Test 4: unknown tool handling
  {
    const { testUnknownTool } = await import("../features/agent/agent.mjs");
    const steps = await testUnknownTool();
    const errors = steps.filter((s) => s.error?.includes("unknown tool"));
    check("unknown-tool: stops gracefully", errors.length > 0, "no unknown tool error found");
  }

  return results;
}
