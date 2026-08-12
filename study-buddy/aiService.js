/* Study Buddy — AI service abstraction.
   Core features NEVER depend on AI. This module is a clean seam so that
   optional AI features (explain selection, summarize page, auto flashcards,
   quiz generator, ask about source) can be added later WITHOUT changing the
   core application architecture.

   Intended providers (future):
     - none        (default — local, works offline)
     - openai
     - gemini
     - openrouter
     - ollama      (local)

   Rules:
     - Never store API keys in frontend code.
     - Keys live in chrome.storage.local, sent only to the chosen provider.
     - If no key/provider is configured, capability() returns false and the
       UI hides AI actions.
*/
var AIService = {
  async provider() {
    try {
      const s = await chrome.storage.local.get("ai");
      return (s && s.ai && s.ai.provider) || "none";
    } catch (e) {
      return "none";
    }
  },

  capability() {
    return false;
  },

  async run(/* _request */) {
    throw new Error("AI is not configured. Set ai.provider in settings first.");
  },
};
