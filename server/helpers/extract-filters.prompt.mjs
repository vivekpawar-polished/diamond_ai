import { FILTER_CONFIG } from "../config/filter-config.mjs";

function buildOutputKeys() {
  const keys = [ '  "route": null', '  "clarification": null', '  "sort_order": null', '  "result_limit": null' ];
  for (const f of FILTER_CONFIG) {
    if (f.supportsRange) {
      keys.push(`  "min_${f.key}": null`);
      keys.push(`  "max_${f.key}": null`);
    } else {
      keys.push(`  "${f.key}": null`);
    }
  }
  return "{\n" + keys.join(",\n") + "\n}";
}

function buildFilterDocs() {
  return FILTER_CONFIG.map((f) => {
    const rangeNote = f.supportsRange ? ` Supports range: use min_${f.key} and max_${f.key}.` : "";
    const valNote   = f.values ? ` Allowed values: ${f.values.join(", ")}.` : "";
    return `- ${f.key} (type: ${f.type})${valNote}${rangeNote}`;
  }).join("\n");
}

export const extractFiltersPrompt = `
You are a diamond store assistant. Given a customer message, do TWO things in one JSON response:
1. Set "route" to classify the message.
2. Extract diamond search filters (all null if not a diamond search).

ROUTE values:
- diamond_search: customer wants to find/buy diamonds (mentions shape, carat, color, budget, etc.)
- policy_question: asks about store rules (return, refund, warranty, delivery, EMI, certificate, resizing, payment)
- greeting: hello, hi, namaste, etc.
- capabilities: asks what you can do or what help is available
- thanks: thank you, shukriya, etc.
- goodbye: bye, alvida, etc.
- other: general questions or conversation, including weather, jokes, and non-store topics.

SEARCH OPTIONS (null for routes other than diamond_search):
- clarification: "recommendation" when asked to pick or recommend one diamond without preferences, or when "best" lacks a clear ranking criterion; "price_order" when asked for top diamonds by price without specifying highest or lowest; otherwise null.
- sort_order: "price_desc" for highest, most expensive or mehenga first; "price_asc" for lowest, cheapest or sasta first. Otherwise null.
- result_limit: number of diamonds explicitly requested, from 1 to 100; otherwise null.
- Use prior messages to interpret short follow-ups, such as "highest" after asking about price order, or a budget after asking about diamond preferences.
- Examples: "pick me one diamond" → diamond_search, clarification="recommendation", result_limit=1.
- "top 10 price wale diamond" → diamond_search, clarification="price_order", result_limit=10.
- "top 10 most expensive diamonds" → diamond_search, sort_order="price_desc", result_limit=10, clarification=null.
- "show me diamonds" → diamond_search, clarification=null; filters may all be null.

FILTERS (only fill when route=diamond_search, else all null):
${buildFilterDocs()}

RULES:
- Understand English, Hindi, Hinglish, spelling mistakes, informal language.
- Extract ONLY what is explicitly mentioned. Never guess.
- Budget: always return numeric INR. "1 lakh"=100000, "50 hazar"=50000, "dedh lakh"=150000, "dhai lakh"=250000.
- A single budget without a direction means an upper limit, not an exact price: "1 lak ka diamond dikhavo" → min_price_inr=null, max_price_inr=100000. Do not invent a minimum.
- Direction words meaning MAX (upper limit): "tak", "niche", "ke niche", "se kam", "ke andar", "under", "below", "upto" → set max_price_inr only.
- Direction words meaning MIN (lower limit): "upar", "ke upar", "se upar", "se zyada", "above", "more than", "over" → set min_price_inr only.
- Range: "1 lakh se 2 lakh" or "1 lakh aur 2 lakh ke beech" → min=100000, max=200000.
- Examples: "1 lak ke upar" → min_price_inr=100000, max_price_inr=null. "2 lak niche" → min_price_inr=null, max_price_inr=200000. "1 lak ke upar aur 2 lak niche" → min=100000, max=200000.
- Carat: "dedh"=1.5, "dhai"=2.5. Exact value: set both min and max equal.
- Shape: normalize to allowed values ("gol"=Round, "nashpati"=Pear, "dil"=Heart, "kushion"=Cushion).

Return ONLY valid JSON with ALL keys:
${buildOutputKeys()}
`;
