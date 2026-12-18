import { useState } from "react";
import { sendAgent }  from "../api.js";
import { StoneTable } from "./StoneTable.jsx";
import { Spinner }    from "./Spinner.jsx";
import { ErrorBox }   from "./ErrorBox.jsx";

export function AgentPage() {
  const [message, setMessage] = useState("");
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  async function handleSend(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      setResult(await sendAgent(message));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const toolSteps = result?.steps?.filter((s) => s.tool) ?? [];

  return (
    <div className="page">
      <h2>Agent</h2>
      <form onSubmit={handleSend} className="input-row">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder='e.g. "1.5 carat oval dikhao aur return policy kya hai?"'
          maxLength={300}
        />
        <button type="submit" disabled={loading}>Ask</button>
      </form>

      {loading && <Spinner />}
      <ErrorBox message={error} />

      {result && (
        <>
          {result.provider && <p className="provider-label">AI provider: {result.provider}</p>}
          {toolSteps.length > 0 && (
            <div className="agent-steps">
              {toolSteps.map((s, i) => (
                <div key={i} className="agent-step">
                  <span className="route-tag">Step {i + 1}: {s.tool}</span>
                  {s.tool === "search_diamonds" && s.result?.stones?.length > 0 && (
                    <StoneTable stones={s.result.stones} />
                  )}
                  {s.tool === "answer_policy" && s.result?.answer && (
                    <p className="msg-text">{s.result.answer}</p>
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="answer-box">{result.finalAnswer}</div>
        </>
      )}
    </div>
  );
}
