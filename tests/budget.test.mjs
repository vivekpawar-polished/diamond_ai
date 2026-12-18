import { test } from "node:test";
import assert from "node:assert/strict";

process.env.IS_PROD = "false";
let response;
globalThis.fetch = async () => ({
  json: async () => ({ message: { content: JSON.stringify(response) } }),
});
const { extractFilters } = await import("../server/helpers/diamond.helper.mjs");

test("an undirected budget is an upper limit, not an exact price", async () => {
  for (const [message, amount] of [
    ["1 lak ka diamond dikhavo", 100000],
    ["do lakh me round diamond dikhao", 200000],
    ["1 carat round 2.5L budget", 250000],
    ["50 hazar ka diamond", 50000],
  ]) {
    response = { route: "diamond_search", min_price_inr: amount, max_price_inr: amount, shape: "Round" };
    const filters = await extractFilters(message);
    assert.equal(filters.min_price_inr, null, message);
    assert.equal(filters.max_price_inr, amount, message);
    assert.equal(filters.shape, "Round", message);
  }
});

test("explicit minimums, ranges and exact prices are left to the model", async () => {
  for (const [message, min, max] of [
    ["1 lakh se upar diamond", 100000, null],
    ["1 se 2 lakh diamond", 100000, 200000],
    ["1 lakh se 2 lakh diamond", 100000, 200000],
    ["exactly 1 lakh diamond", 100000, 100000],
  ]) {
    response = { route: "diamond_search", min_price_inr: min, max_price_inr: max };
    const filters = await extractFilters(message);
    assert.equal(filters.min_price_inr, min, message);
    assert.equal(filters.max_price_inr, max, message);
  }
});

test("does not apply a budget to other routes or carat values", async () => {
  response = { route: "policy_question", min_price_inr: null, max_price_inr: null };
  assert.equal((await extractFilters("1 lakh ki return policy")).max_price_inr, null);
  response = { route: "diamond_search", min_price_inr: null, max_price_inr: null };
  assert.equal((await extractFilters("1 carat diamond")).max_price_inr, null);
});
