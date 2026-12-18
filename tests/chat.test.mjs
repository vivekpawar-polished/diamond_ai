import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

process.env.IS_PROD = "false";
let replies = [];
let requests = [];
let queries = [];
globalThis.fetch = async (_url, options) => {
  requests.push(JSON.parse(options.body));
  assert.ok(replies.length, "Unexpected AI request");
  return { json: async () => ({ message: { content: replies.shift() } }) };
};
pg.Client.prototype.connect = async function () {};
pg.Client.prototype.end = async function () {};
pg.Client.prototype.query = async function (sql, params) {
  queries.push({ sql, params });
  return { rows: [{ id: 1 }] };
};

const { handleChat } = await import("../server/controllers/diamond.controller.mjs");

async function chat(message, history = []) {
  let response;
  const res = {
    status(code) { this.statusCode = code; return this; },
    json(data) { response = data; return data; },
  };
  await handleChat({ body: { message, history } }, res);
  return { response, status: res.statusCode };
}

test("asks about an ambiguous price ranking and applies the follow-up", async () => {
  queries = [];
  requests = [];
  replies = [JSON.stringify({ route: "diamond_search", clarification: "price_order", result_limit: 10 })];
  const first = await chat("top 10 price wale diamond");
  assert.match(first.response.reply, /mehange|highest/i);
  assert.equal(queries.length, 0);

  const history = [
    { role: "user", content: "top 10 price wale diamond" },
    { role: "assistant", content: first.response.reply },
  ];
  replies = [JSON.stringify({ route: "diamond_search", sort_order: "price_desc", result_limit: 10 })];
  const second = await chat("highest", history);
  assert.equal(second.response.stones.length, 1);
  assert.match(queries[0].sql, /ORDER BY price_inr DESC, id/);
  assert.deepEqual(queries[0].params, [10]);
  assert.deepEqual(requests[1].messages.slice(1, -1), history);
});

test("asks for preferences before a recommendation and uses a follow-up budget", async () => {
  queries = [];
  replies = [JSON.stringify({ route: "diamond_search", clarification: "recommendation", result_limit: 1 })];
  const first = await chat("pick me one diamond");
  assert.match(first.response.reply, /budget/i);
  assert.equal(queries.length, 0);

  const history = [
    { role: "user", content: "pick me one diamond" },
    { role: "assistant", content: first.response.reply },
  ];
  replies = [JSON.stringify({ route: "diamond_search", min_price_inr: 100000, max_price_inr: 100000, result_limit: 1 })];
  await chat("1 lakh", history);
  assert.match(queries[0].sql, /price_inr <= \$1/);
  assert.deepEqual(queries[0].params, [100000, 1]);
});

test("general questions use the AI and do not query inventory", async () => {
  queries = [];
  replies = [JSON.stringify({ route: "other" }), "The answer is 42."];
  const { response } = await chat("What is 6 times 7?");
  assert.equal(response.reply, "The answer is 42.");
  assert.equal(queries.length, 0);
});

test("can browse unfiltered diamonds ordered by lowest price", async () => {
  queries = [];
  replies = [JSON.stringify({ route: "diamond_search", sort_order: "price_asc", result_limit: 3 })];
  const { response } = await chat("show me the 3 cheapest diamonds");
  assert.equal(response.stones.length, 1);
  assert.match(queries[0].sql, /ORDER BY price_inr ASC, id/);
  assert.deepEqual(queries[0].params, [3]);
});

test("rejects invalid model-generated search options", async () => {
  queries = [];
  replies = [JSON.stringify({ route: "diamond_search", sort_order: "invalid", result_limit: 10 })];
  await assert.rejects(chat("show diamonds"), /Invalid diamond sort order/);
  assert.equal(queries.length, 0);
});

test("rejects malformed or oversized chat history", async () => {
  const { status, response } = await chat("hello", [{ role: "system", content: "test" }]);
  assert.equal(status, 400);
  assert.equal(response.error, "invalid chat history");
});
