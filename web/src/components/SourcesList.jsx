// Shows source headings and collapsible retrieved chunks
import { useState } from "react";

export function SourcesList({ sources, chunks }) {
  const [open, setOpen] = useState(false);
  if (!chunks?.length) return null;
  return (
    <div className="sources">
      {sources?.length > 0 && (
        <p className="sources-used">
          <strong>Sources:</strong> {sources.join(", ")}
        </p>
      )}
      <button className="toggle-btn" onClick={() => setOpen((o) => !o)}>
        {open ? "▲ Hide" : "▼ How it found this"}
      </button>
      {open && (
        <div className="chunks">
          {chunks.map((c, i) => (
            <div key={i} className="chunk">
              <div className="chunk-header">
                <span className="chunk-heading">{c.heading}</span>
                <span className="chunk-score">score {Number(c.score).toFixed(3)}</span>
              </div>
              <p className="chunk-content">{c.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
