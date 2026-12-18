import { useState } from "react";
import { searchDiamonds } from "../api.js";
import { FilterChips } from "./FilterChips.jsx";
import { StoneTable }  from "./StoneTable.jsx";
import { Spinner }     from "./Spinner.jsx";
import { ErrorBox }    from "./ErrorBox.jsx";

export function SearchPage() {
  const [message, setMessage] = useState("");
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  async function handleSearch(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      setResult(await searchDiamonds(message));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <h2>Diamond Search</h2>
      <form onSubmit={handleSearch} className="input-row">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder='e.g. "1.5 carat oval 3 lakh tak"'
          maxLength={300}
        />
        <button type="submit" disabled={loading}>Search</button>
      </form>

      {loading && <Spinner />}
      <ErrorBox message={error} />

      {result && (
        <>
          {result.provider && <p className="provider-label">AI provider: {result.provider}</p>}
          <FilterChips filters={result.filters} />
          {result.note
            ? <p className="note">{result.note}</p>
            : (
              <>
                <p className="results-count">{result.stones.length} diamond{result.stones.length !== 1 ? "s" : ""} found</p>
                <StoneTable stones={result.stones} />
              </>
            )}
        </>
      )}
    </div>
  );
}
