// Diamond search: extract filters from message -> SQL -> print results
import { connect, searchDiamonds } from "../services/database.mjs";
import { extractFilters } from "../features/diamond-search/extract-filters.mjs";

export async function runSearch(message) {
  console.log("Message:", message);
  const filters = await extractFilters(message);
  console.log("Filters:", filters);

  if (!filters.shape && !filters.carat && !filters.budget_inr) {
    console.log("\nYe diamond se related nahi lag raha. Shape, carat ya budget batao.");
    return;
  }

  const db = await connect();
  try {
    const rows = await searchDiamonds(db, filters, { verbose: true });
    if (rows.length === 0) {
      console.log("\nKoi match nahi mila. Budget ya carat thoda badal ke dekho.");
    } else {
      console.log(`\n${rows.length} diamond mile:`);
      for (const r of rows)
        console.log(`- ${r.shape}  ${r.carat} ct  ${r.color}/${r.clarity}  Rs ${r.price_inr.toLocaleString("en-IN")}`);
    }
  } finally {
    await db.end();
  }
}
