// Shows what the AI extracted — dynamically renders all non-null filter keys
const LABELS = {
  shape: "Shape",
  min_carat: "Carat ≥", max_carat: "Carat ≤",
  min_color: "Color ≥", max_color: "Color ≤",
  min_clarity: "Clarity ≥", max_clarity: "Clarity ≤",
  cut: "Cut", polish: "Polish", symmetry: "Symmetry",
  fluorescence: "Fluorescence", lab: "Lab",
  min_price_inr: "Budget ≥", max_price_inr: "Budget ≤",
  min_depth_pct: "Depth% ≥", max_depth_pct: "Depth% ≤",
  min_table_pct: "Table% ≥", max_table_pct: "Table% ≤",
  min_length_mm: "Length ≥", max_length_mm: "Length ≤",
  min_width_mm:  "Width ≥",  max_width_mm:  "Width ≤",
  min_depth_mm:  "Depth ≥",  max_depth_mm:  "Depth ≤",
  min_ratio: "Ratio ≥", max_ratio: "Ratio ≤",
  cert_no: "Cert#", stock_id: "Stock#", inscription: "Inscription",
  availability: "Availability",
};

function formatValue(key, value) {
  if (key.includes("price_inr")) return `Rs ${Number(value).toLocaleString("en-IN")}`;
  if (key.includes("carat"))     return `${value} ct`;
  if (key.includes("pct"))       return `${value}%`;
  if (key.includes("mm"))        return `${value} mm`;
  return String(value);
}

export function FilterChips({ filters }) {
  if (!filters) return null;
  const chips = Object.entries(filters)
    .filter(([key, value]) => value != null && !["route", "clarification", "sort_order", "result_limit"].includes(key))
    .map(([k, v]) => ({ label: LABELS[k] ?? k, value: formatValue(k, v) }));

  if (chips.length === 0) return null;
  return (
    <div className="filter-chips">
      <span className="chips-label">AI understood:</span>
      {chips.map((c) => (
        <span key={c.label} className="chip">
          <span className="chip-key">{c.label}</span> {c.value}
        </span>
      ))}
    </div>
  );
}
