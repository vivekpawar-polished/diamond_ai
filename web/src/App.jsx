import { useState, useEffect } from "react";
import { SearchPage } from "./components/SearchPage.jsx";
import { AskPage }    from "./components/AskPage.jsx";
import { fetchHealth } from "./api.js";

export default function App() {
  const [page,   setPage]   = useState("search");
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetchHealth().then(setHealth);
  }, []);

  const allOk = health?.ollama && health?.database;

  return (
    <>
      <header className="header">
        <span className="logo">💎 Diamond AI</span>
        <nav>
          <button className={page === "search" ? "active" : ""} onClick={() => setPage("search")}>Search</button>
          <button className={page === "ask"    ? "active" : ""} onClick={() => setPage("ask")}>Policy Q&amp;A</button>
        </nav>
        <span
          className={`status-dot ${health === null ? "unknown" : allOk ? "ok" : "fail"}`}
          title={health === null ? "Checking…" : allOk ? "All systems up" : "Ollama or DB not ready"}
        />
      </header>
      <main>
        {page === "search" ? <SearchPage /> : <AskPage />}
      </main>
    </>
  );
}
