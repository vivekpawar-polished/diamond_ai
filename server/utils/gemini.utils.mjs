// Gemini API backend — same function signatures as ollama.utils.mjs
import { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_EMBED_MODEL } from "../../config/index.mjs";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

async function geminiRequest(path, options) {
  if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is required when IS_PROD=true");
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": GEMINI_API_KEY,
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(`Gemini error: ${data.error?.message ?? res.statusText}`);
  return data;
}

function toGeminiSchema(schema) {
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  const type = types.find((value) => value !== "null");
  const converted = { type: type.toUpperCase() };

  if (types.includes("null")) converted.nullable = true;
  if (schema.enum) converted.enum = schema.enum;
  if (schema.required) converted.required = schema.required;
  if (schema.properties) {
    converted.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, value]) => [key, toGeminiSchema(value)])
    );
  }
  if (schema.items) converted.items = toGeminiSchema(schema.items);
  return converted;
}

export async function ollamaChatMessages(messages, format, _model = GEMINI_MODEL) {
  const system = messages.find((message) => message.role === "system")?.content;
  const contents = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

  const generationConfig = { temperature: 0 };
  if (format) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = toGeminiSchema(format);
  }

  const data = await geminiRequest(`/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents,
      generationConfig,
    }),
  });
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no generated content");
  return text;
}

export async function ollamaChat(system, user, model) {
  return ollamaChatMessages([
    { role: "system", content: system },
    { role: "user", content: user },
  ], undefined, model);
}

export async function ollamaChatStructured(system, user, format, model) {
  return JSON.parse(await ollamaChatMessages([
    { role: "system", content: system },
    { role: "user", content: user },
  ], format, model));
}

export async function ollamaEmbed(text, kind) {
  const data = await geminiRequest(`/models/${GEMINI_EMBED_MODEL}:embedContent`, {
    method: "POST",
    body: JSON.stringify({
      content: { parts: [{ text }] },
      taskType: kind === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT",
    }),
  });
  return data.embedding.values;
}

export async function ollamaGetModels() {
  const data = await geminiRequest("/models", { method: "GET" });
  return data.models.map((model) => model.name.replace(/^models\//, ""));
}
