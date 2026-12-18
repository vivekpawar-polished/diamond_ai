import { IS_PROD } from "../../config/index.mjs";

export const AI_PROVIDER = IS_PROD ? "Gemini" : "Ollama";

export const { ollamaChat, ollamaChatMessages, ollamaChatStructured, ollamaEmbed, ollamaGetModels } = IS_PROD
  ? await import("./gemini.utils.mjs")
  : await import("./ollama-local.utils.mjs");
