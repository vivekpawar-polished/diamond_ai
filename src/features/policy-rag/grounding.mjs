// Grounding check: ensures LLM answer only contains numbers present in the context

// Hindi/Hinglish number words -> numeric value
const HINDI_WORDS = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10 };

// Multipliers: "2 lakh" -> 200000, "3 hazar" -> 3000
const MULTIPLIERS = [
  { re: /\b(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/gi,            mul: 100000 },
  { re: /\b(\d+(?:\.\d+)?)\s*(?:hazar|hazaar|thousand|k)\b/gi, mul: 1000  },
];

// Normalise a raw text into a Set of plain numeric strings (e.g. "200000", "7", "1500")
export function extractNumbers(text) {
  const nums = new Set();
  let t = text.toLowerCase();

  // Replace Hindi number words with their digit equivalents
  for (const [word, val] of Object.entries(HINDI_WORDS)) {
    t = t.replace(new RegExp(`\\b${word}\\b`, "g"), String(val));
  }

  // Expand "2 lakh" -> 200000, "3 hazar" -> 3000
  for (const { re, mul } of MULTIPLIERS) {
    for (const m of t.matchAll(re)) {
      nums.add(String(Math.round(Number(m[1]) * mul)));
    }
    // Remove matched phrases so the bare digit isn't also added
    t = t.replace(re, " ");
  }

  // Remove commas from numbers like "1,500" -> "1500"
  t = t.replace(/(\d),(\d)/g, "$1$2");

  // Collect all remaining plain numbers
  for (const m of t.matchAll(/\b\d+(?:\.\d+)?\b/g)) {
    nums.add(m[0]);
  }

  return nums;
}

// Returns array of numbers in `answer` that are NOT present in `context`.
// Empty array means the answer is fully grounded.
export function findUngroundedNumbers(answer, context) {
  const answerNums  = extractNumbers(answer);
  const contextNums = extractNumbers(context);
  return [...answerNums].filter((n) => !contextNums.has(n));
}
