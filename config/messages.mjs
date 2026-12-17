// All customer-facing reply templates. Edit here, nowhere else.

const CAPABILITIES_HI = `💎 Diamond dhoondhna: shape, carat aur budget batayein
📋 Store policies: return, warranty, certificate, delivery, payment/EMI, ring resizing`;

const CAPABILITIES_EN = `💎 Find a diamond: tell me the shape, carat and budget
📋 Store policies: return, warranty, certificate, delivery, payment/EMI, ring resizing`;

export const MESSAGES = {
  hi: {
    greeting: `Namaste! 👋 Hamare diamond store mein aapka swagat hai.

Main aapki in cheezon mein madad kar sakta hoon:
${CAPABILITIES_HI}

Aap aise poochh sakte hain:
• "1.5 carat oval 3 lakh tak"
• "return policy kya hai?"

Bataiye, main aapki kaise madad karun?`,

    capabilities: `Main aapki in cheezon mein madad kar sakta hoon:
${CAPABILITIES_HI}

Aap aise poochh sakte hain:
• "oval 2 carat 5 lakh tak dikhao"
• "warranty mein kya cover hota hai?"`,

    other: `Maaf kijiye, main is sawaal mein madad nahi kar sakta. Main sirf diamond aur store policies ke baare mein jawab de sakta hoon:
${CAPABILITIES_HI}

Kripya inmein se koi sawaal poochhiye, jaise:
• "oval 2 carat 5 lakh tak dikhao"
• "delivery kitne din me hogi?"`,

    thanks:  `Aapka swagat hai! 😊 Diamond ya store policy ka koi aur sawaal ho to zaroor poochhiye.`,
    goodbye: `Dhanyavad! Phir milenge. Diamond ya policy ka koi sawaal ho to kabhi bhi poochhiye. 👋`,
  },

  en: {
    greeting: `Hello! 👋 Welcome to our diamond store.

I can help you with:
${CAPABILITIES_EN}

You can ask things like:
• "1.5 carat oval under 3 lakh"
• "What is the return policy?"

How can I help you today?`,

    capabilities: `I can help you with:
${CAPABILITIES_EN}

You can ask things like:
• "Show me a 2 carat oval under 5 lakh"
• "What does the warranty cover?"`,

    other: `Sorry, I can't help with that. I can only answer questions about diamonds and our store policies:
${CAPABILITIES_EN}

Please ask me one of these, for example:
• "Show me a 2 carat oval under 5 lakh"
• "How long does delivery take?"`,

    thanks:  `You're welcome! 😊 Feel free to ask if you have any other question about diamonds or our policies.`,
    goodbye: `Thank you! See you again. Ask me anytime about diamonds or our policies. 👋`,
  },
};

// Jawab jo document mein nahi mila (policy ka sawaal, par jawab nahi)
export const REFUSAL = "Is baare mein meri jaankari mein kuch nahi hai.";

// Hindi/Hinglish signal words — if any present, use "hi" templates
const HI_WORDS = /\b(kya|hai|mein|ka|ki|ke|ko|se|aur|nahi|hain|tha|thi|karo|dikhao|batao|chahiye|milega|milti|hoga|hogi|lakh|hazar|tak|aapka|mujhe|humara|hamara|swagat|poochh|sawaal|jawab|shukriya|dhanyavad|namaste|alag|kitne|kitna|kaise|kaisa|kaun|kab|kyun|phir|sirf|bhi|par|lekin|agar|toh|wala|wali|wale|accha|theek|bahut|thoda|zyada|kam|upar|neeche|andar|bahar|alvida|milenge)\b/i;

// Returns "hi" if message contains Hindi/Hinglish words, else "en"
export function detectLang(message) {
  return HI_WORDS.test(message) ? "hi" : "en";
}

// Returns the right template string for a smalltalk sub-route
export function getSmallTalkReply(subRoute, message) {
  const lang = detectLang(message);
  return MESSAGES[lang][subRoute] ?? MESSAGES[lang].other;
}
