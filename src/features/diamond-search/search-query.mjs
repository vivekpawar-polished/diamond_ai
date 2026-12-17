// SQL correctness helpers for eval sql — no AI involved
export function ruleViolations(f, rows) {
  const bad = [];
  for (const r of rows) {
    if (f.shape && r.shape !== f.shape) bad.push(`id ${r.id}: shape ${r.shape} != ${f.shape}`);
    if (f.carat && Math.abs(r.carat - f.carat) > 0.1 + 1e-9) bad.push(`id ${r.id}: carat ${r.carat} door hai ${f.carat} se`);
    if (f.budget_inr && r.price_inr > f.budget_inr) bad.push(`id ${r.id}: price ${r.price_inr} > budget ${f.budget_inr}`);
  }
  return bad;
}

export function expectedIds(f, allRows) {
  return allRows
    .filter((r) =>
      (!f.shape || r.shape === f.shape) &&
      (!f.carat || Math.abs(r.carat - f.carat) <= 0.1 + 1e-9) &&
      (!f.budget_inr || r.price_inr <= f.budget_inr)
    )
    .sort((a, b) => a.price_inr - b.price_inr || a.id - b.id)
    .slice(0, 5)
    .map((r) => r.id);
}
