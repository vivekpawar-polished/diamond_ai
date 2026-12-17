// Parses budget from raw message text — code does this, not AI
const NUMBER_WORDS = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10 };
const NUM = "(\\d+(?:\\.\\d+)?|" + Object.keys(NUMBER_WORDS).join("|") + ")";

function toNumber(token) {
  return token in NUMBER_WORDS ? NUMBER_WORDS[token] : Number(token);
}

export function parseBudget(message) {
  const text = message.toLowerCase().replace(/(\d),(?=\d)/g, "$1");

  const lakh = text.match(new RegExp("\\b" + NUM + "\\s*(?:lakhs?|lacs?|l)\\b"));
  if (lakh) return Math.round(toNumber(lakh[1]) * 100000);

  const thousand = text.match(new RegExp("\\b" + NUM + "\\s*(?:hazar|hazaar|thousand|k)\\b"));
  if (thousand) return Math.round(toNumber(thousand[1]) * 1000);

  const plain = text.match(/\b(\d{4,})\b(?!\s*(?:ct|carat|karat))/);
  if (plain) return Number(plain[1]);

  return null;
}
