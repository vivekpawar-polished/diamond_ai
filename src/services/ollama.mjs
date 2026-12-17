// Ollama HTTP calls: chat() and embed()
import { OLLAMA_URL, CHAT_MODEL, EMBED_MODEL } from "../../config/index.mjs";

export async function chat(system, user) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      model: CHAT_MODEL,
      stream: false,
      options: { temperature: 0 },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  const data = await res.json();
  return data.message.content;
}

export async function chatStructured(system, user, format) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    body: JSON.stringify({
      model: CHAT_MODEL,
      stream: false,
      format,
      options: { temperature: 0 },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  const data = await res.json();
  return JSON.parse(data.message.content);
}

// nomic-embed-text needs "search_document:" or "search_query:" prefix
export async function embed(text, kind /* "document" | "query" */) {
  const res = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: "POST",
    body: JSON.stringify({ model: EMBED_MODEL, input: `search_${kind}: ${text}` }),
  });
  const data = await res.json();
  if (!data.embeddings) throw new Error("Embedding nahi mila: " + JSON.stringify(data) + " (Ollama update karo?)");
  return data.embeddings[0];
}
