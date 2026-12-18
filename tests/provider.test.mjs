import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

for (const [isProd, provider] of [["true", "Gemini"], ["false", "Ollama"]]) {
  test(`API responses identify ${provider}`, () => {
    const script = `
      import assert from "node:assert/strict";
      import pg from "pg";

      pg.Client.prototype.connect = async function () {};
      pg.Client.prototype.end = async function () {};
      pg.Client.prototype.query = async function () { return { rows: [] }; };

      let output = { route: "diamond_search" };
      globalThis.fetch = async (url) => {
        const text = JSON.stringify(output);
        const data = String(url).includes(":embedContent")
          ? { embedding: { values: [0.1] } }
          : String(url).endsWith("/api/embed")
            ? { embeddings: [[0.1]] }
            : { candidates: [{ content: { parts: [{ text }] } }], message: { content: text } };
        return { ok: true, json: async () => data };
      };

      const { searchDiamonds, handleChat, askPolicy, handleAgent } =
        await import("./server/controllers/diamond.controller.mjs");
      const res = { json(data) { this.body = data; return data; } };
      const check = async (handler, body) => {
        res.body = undefined;
        await handler({ body }, res);
        assert.equal(res.body?.provider, ${JSON.stringify(provider)});
      };

      await check(searchDiamonds, { message: "diamond" });
      output = { route: "diamond_search", shape: "Round" };
      await check(searchDiamonds, { message: "round diamond" });
      await check(handleChat, { message: "round diamond" });
      output = { route: "greeting" };
      await check(handleChat, { message: "hello" });
      output = { route: "policy_question" };
      await check(handleChat, { message: "return policy" });
      await check(askPolicy, { question: "return policy" });
      output = { action: "finish" };
      await check(handleAgent, { message: "hello" });
    `;
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
      cwd: process.cwd(),
      env: { ...process.env, IS_PROD: isProd, GEMINI_API_KEY: "test-key" },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
  });
}
