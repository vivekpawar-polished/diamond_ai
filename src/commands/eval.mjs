// All eval sub-commands: extraction, sql, retrieval, answers, grounding
import { readFileSync } from "node:fs";
import { connect, searchDiamonds } from "../services/database.mjs";
import { extractFilters } from "../features/diamond-search/extract-filters.mjs";
import { ruleViolations, expectedIds } from "../features/diamond-search/search-query.mjs";
import { retrieve } from "../features/policy-rag/retrieve.mjs";
import { answerQuestion, checkAnswer } from "../features/policy-rag/answer.mjs";
import { findUngroundedNumbers } from "../features/policy-rag/grounding.mjs";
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
    default:
      console.log("Unknown eval sub-command. Use: extraction | sql | retrieval | answers");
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
