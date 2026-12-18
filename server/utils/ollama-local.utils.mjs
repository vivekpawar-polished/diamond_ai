// Local Ollama backend
import { OLLAMA_URL, CHAT_MODEL, EMBED_MODEL } from "../../config/index.mjs";

export async function ollamaChatMessages(messages, format, model = CHAT_MODEL) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      model,
      stream: false,
      ...(format ? { format } : {}),
      options: { temperature: 0 },
      messages,
    }),
  });
  const data = await res.json();
  return data.message.content;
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
  const res = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: "POST",
    body: JSON.stringify({ model: EMBED_MODEL, input: `search_${kind}: ${text}` }),
  });
  const data = await res.json();
  if (!data.embeddings) throw new Error("Embedding nahi mila: " + JSON.stringify(data));
  return data.embeddings[0];
}

export async function ollamaGetModels() {
  const data = await fetch(`${OLLAMA_URL}/api/tags`).then((r) => r.json());
  return data.models.map((m) => m.name);
}
