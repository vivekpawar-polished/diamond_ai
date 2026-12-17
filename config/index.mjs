// All runtime settings — read from .env, with same defaults as before
import { readFileSync } from "node:fs";

function loadEnv() {
  try {
    for (const line of readFileSync(".env", "utf8").split("\n")) {
      const m = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {}
}
loadEnv();

export const DB_URL     = process.env.DATABASE_URL  ?? "postgres://postgres:localdev@127.0.0.1:5433/diamonds";
export const OLLAMA_URL = process.env.OLLAMA_URL     ?? "http://localhost:11434";
export const CHAT_MODEL = process.env.CHAT_MODEL     ?? "llama3";
export const EMBED_MODEL= process.env.EMBED_MODEL    ?? "nomic-embed-text";
export const MIN_SCORE  = Number(process.env.MIN_SCORE  ?? 0.55);
export const RETRIEVE_K = Number(process.env.RETRIEVE_K ?? 3);
export const SHAPES      = ["round", "oval", "princess", "emerald", "cushion", "pear"];
export const PORT        = Number(process.env.PORT ?? 3001);
export const AGENT_MODEL = process.env.AGENT_MODEL ?? process.env.CHAT_MODEL ?? "llama3";
