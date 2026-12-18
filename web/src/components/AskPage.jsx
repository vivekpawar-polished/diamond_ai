import { useState } from "react";
import { askQuestion } from "../api.js";
import { SourcesList } from "./SourcesList.jsx";
import { Spinner }     from "./Spinner.jsx";
import { ErrorBox }    from "./ErrorBox.jsx";

export function AskPage() {
  const [question, setQuestion] = useState("");
  const [result,   setResult]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);

  async function handleAsk(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      setResult(await askQuestion(question));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <h2>Policy Q&amp;A</h2>
      <form onSubmit={handleAsk} className="input-row">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder='e.g. "return policy kya hai?"'
          maxLength={300}
        />
        <button type="submit" disabled={loading}>Ask</button>
      </form>

      {loading && <Spinner />}
      <ErrorBox message={error} />

      {result && (
        <>
          {result.provider && <p className="provider-label">AI provider: {result.provider}</p>}
          <div className={`answer-box ${result.refused ? "refused" : ""}`}>
            {result.answer}
          </div>
          <SourcesList sources={result.sources} chunks={result.chunks} />
        </>
      )}
    </div>
  );
}
