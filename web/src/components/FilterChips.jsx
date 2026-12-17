// Shows what the AI extracted: shape, carat, budget as small chips
export function FilterChips({ filters }) {
  if (!filters) return null;
  const chips = [
    filters.shape      && { label: "Shape",  value: filters.shape },
    filters.carat      && { label: "Carat",  value: `${filters.carat} ct` },
    filters.budget_inr && { label: "Budget", value: `Rs ${filters.budget_inr.toLocaleString("en-IN")}` },
  ].filter(Boolean);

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
