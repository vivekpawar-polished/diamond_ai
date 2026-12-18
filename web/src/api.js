// All API calls to the Express server
async function post(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Server error");
  return data;
}

export const searchDiamonds = (message)  => post("/api/search", { message });
export const askQuestion    = (question) => post("/api/ask",    { question });
export const sendChat       = (message, history = []) => post("/api/chat", { message, history });
export const sendAgent      = (message)  => post("/api/agent",  { message });
export const fetchHealth    = ()         => fetch("/api/health").then((r) => r.json()).catch(() => null);
