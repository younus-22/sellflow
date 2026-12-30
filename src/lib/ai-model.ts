// The Test chat model. Gemini 2.5 Flash Lite reads photos, answers in Bangla or
// Banglish, and stays cheap enough for the current OpenRouter credit.
export const TEST_CHAT_MODEL = "google/gemini-2.5-flash-lite";

export function chosenModel(): string {
  return process.env.AI_MODEL?.trim() || TEST_CHAT_MODEL;
}
