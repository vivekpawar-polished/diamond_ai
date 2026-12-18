type Route = "greeting" | "capabilities" | "thanks" | "goodbye" | "other";
type Lang  = "hi" | "en";

const CAPABILITIES_HI = `💎 Diamond dhoondhna: shape, carat aur budget batayein\n📋 Store policies: return, warranty, certificate, delivery, payment/EMI, ring resizing`;
const CAPABILITIES_EN = `💎 Find a diamond: tell me the shape, carat and budget\n📋 Store policies: return, warranty, certificate, delivery, payment/EMI, ring resizing`;

export const MESSAGES: Record<Lang, Record<Route, string>> = {
  hi: {
    greeting: `Namaste! 👋 Hamare diamond store mein aapka swagat hai.\n\nMain aapki in cheezon mein madad kar sakta hoon:\n${CAPABILITIES_HI}\n\nAap aise poochh sakte hain:\n• "1.5 carat oval 3 lakh tak"\n• "return policy kya hai?"\n\nBataiye, main aapki kaise madad karun?`,
    capabilities: `Main aapki in cheezon mein madad kar sakta hoon:\n${CAPABILITIES_HI}\n\nAap aise poochh sakte hain:\n• "oval 2 carat 5 lakh tak dikhao"\n• "warranty mein kya cover hota hai?"`,
    other: `Maaf kijiye, main is sawaal mein madad nahi kar sakta. Main sirf diamond aur store policies ke baare mein jawab de sakta hoon:\n${CAPABILITIES_HI}\n\nKripya inmein se koi sawaal poochhiye, jaise:\n• "oval 2 carat 5 lakh tak dikhao"\n• "delivery kitne din me hogi?"`,
    thanks:  `Aapka swagat hai! 😊 Diamond ya store policy ka koi aur sawaal ho to zaroor poochhiye.`,
    goodbye: `Dhanyavad! Phir milenge. Diamond ya policy ka koi sawaal ho to kabhi bhi poochhiye. 👋`,
  },
  en: {
    greeting: `Hello! 👋 Welcome to our diamond store.\n\nI can help you with:\n${CAPABILITIES_EN}\n\nYou can ask things like:\n• "1.5 carat oval under 3 lakh"\n• "What is the return policy?"\n\nHow can I help you today?`,
    capabilities: `I can help you with:\n${CAPABILITIES_EN}\n\nYou can ask things like:\n• "Show me a 2 carat oval under 5 lakh"\n• "What does the warranty cover?"`,
    other: `Sorry, I can't help with that. I can only answer questions about diamonds and our store policies:\n${CAPABILITIES_EN}\n\nPlease ask me one of these, for example:\n• "Show me a 2 carat oval under 5 lakh"\n• "How long does delivery take?"`,
    thanks:  `You're welcome! 😊 Feel free to ask if you have any other question about diamonds or our policies.`,
    goodbye: `Thank you! See you again. Ask me anytime about diamonds or our policies. 👋`,
  },
};

export const REFUSAL = "Is baare mein meri jaankari mein kuch nahi hai.";

const HI_WORDS = /\b(kya|hai|mein|ka|ki|ke|ko|se|aur|nahi|hain|tha|thi|karo|dikhao|batao|chahiye|milega|milti|hoga|hogi|lakh|hazar|tak|aapka|mujhe|humara|hamara|swagat|poochh|sawaal|jawab|shukriya|dhanyavad|namaste|alag|kitne|kitna|kaise|kaisa|kaun|kab|kyun|phir|sirf|bhi|par|lekin|agar|toh|wala|wali|wale|accha|theek|bahut|thoda|zyada|kam|upar|neeche|andar|bahar|alvida|milenge)\b/i;

export function detectLang(message: string): Lang {
  return HI_WORDS.test(message) ? "hi" : "en";
}

export function getSmallTalkReply(subRoute: Route, message: string): string {
  const lang = detectLang(message);
  return MESSAGES[lang][subRoute] ?? MESSAGES[lang].other;
}
