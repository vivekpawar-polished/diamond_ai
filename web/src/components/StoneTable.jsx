const SHAPE_EMOJI = { Round:"🔵", Oval:"🥚", Princess:"🔷", Emerald:"💚", Cushion:"🟦", Pear:"🍐", Marquise:"🔶", Radiant:"✨", Asscher:"🔲", Heart:"❤️" };

function availBadge(a) {
  if (a === "available") return <span className="badge badge-available">Available</span>;
  if (a === "hold")      return <span className="badge badge-hold">On Hold</span>;
  return                        <span className="badge badge-sold">Sold</span>;
}

export function StoneTable({ stones }) {
  if (!stones?.length) return null;
  return (
    <div className="stone-grid">
      {stones.map((s) => (
        <div key={s.id} className="stone-card">
          <div className="stone-card-header">
            <span className="stone-shape-icon">{SHAPE_EMOJI[s.shape] ?? "💎"}</span>
            <div>
              <div className="stone-title">{s.shape} — {s.carat} ct</div>
              <div className="stone-stock">{s.stock_id ?? `#${s.id}`}</div>
            </div>
            <div className="stone-price">₹{s.price_inr.toLocaleString("en-IN")}</div>
          </div>

          <div className="stone-badges">
            <span className="badge badge-grade">{s.color}</span>
            <span className="badge badge-grade">{s.clarity}</span>
            {s.lab && <span className="badge badge-lab">{s.lab}</span>}
            {availBadge(s.availability)}
          </div>

          <div className="stone-specs">
            <div className="spec"><span>Cut</span><strong>{s.cut ?? "—"}</strong></div>
            <div className="spec"><span>Polish</span><strong>{s.polish ?? "—"}</strong></div>
            <div className="spec"><span>Symmetry</span><strong>{s.symmetry ?? "—"}</strong></div>
            <div className="spec"><span>Fluorescence</span><strong>{s.fluorescence ?? "—"}</strong></div>
            {s.length_mm && <div className="spec"><span>L×W×D</span><strong>{s.length_mm}×{s.width_mm}×{s.depth_mm} mm</strong></div>}
            {s.depth_pct && <div className="spec"><span>Depth</span><strong>{s.depth_pct}%</strong></div>}
            {s.table_pct && <div className="spec"><span>Table</span><strong>{s.table_pct}%</strong></div>}
          </div>
        </div>
      ))}
    </div>
  );
}
