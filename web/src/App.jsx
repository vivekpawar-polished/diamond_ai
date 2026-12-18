import { useState, useEffect } from "react";
import { ChatPage }   from "./components/ChatPage.jsx";
import { SearchPage } from "./components/SearchPage.jsx";
import { AskPage }    from "./components/AskPage.jsx";
import { AgentPage }  from "./components/AgentPage.jsx";
import { fetchHealth } from "./api.js";

export default function App() {
  const [page,   setPage]   = useState("chat");
  const [health, setHealth] = useState(null);

  useEffect(() => { fetchHealth().then(setHealth); }, []);

  const allOk = health?.ai && health?.database;

  return (
    <>
      <header className="header">
        <span className="logo">💎 Diamond AI</span>
        <nav>
          <button className={page === "chat"   ? "active" : ""} onClick={() => setPage("chat")}>Chat</button>
          <button className={page === "search" ? "active" : ""} onClick={() => setPage("search")}>Search</button>
          <button className={page === "ask"    ? "active" : ""} onClick={() => setPage("ask")}>Policy Q&amp;A</button>
          <button className={page === "agent"  ? "active" : ""} onClick={() => setPage("agent")}>Agent</button>
        </nav>
        <span
          className={`status-dot ${health === null ? "unknown" : allOk ? "ok" : "fail"}`}
          title={health === null ? "Checking…" : allOk ? "All systems up" : `${health?.provider ?? "AI provider"} or DB not ready`}
        />
      </header>
      <main className={page === "chat" ? "main-chat" : ""}>
        {page === "chat"   && <ChatPage />}
        {page === "search" && <SearchPage />}
        {page === "ask"    && <AskPage />}
        {page === "agent"  && <AgentPage />}
      </main>
    </>
  );
}
