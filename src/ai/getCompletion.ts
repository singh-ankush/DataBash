import { openAIClient, openRouterClient } from "./client";

export const getChatCompletion = async (
  prompt: string
): Promise<string> => {
  // If the developer provides a pre-computed plan via PLAN_JSON, use it
  if (process.env.PLAN_JSON) {
    console.log("🔧 Using PLAN_JSON from environment (developer-supplied plan)");
    return process.env.PLAN_JSON;
  }

  // 1️⃣ Try OpenAI first
  try {
    const res = await openAIClient.chat.completions.create({
      model: process.env.OPENAI_MODEL!,
      messages: [{ role: "user", content: prompt }],
      temperature: 0
    });

    return res.choices[0].message.content!;
  } catch (openAiError) {
    console.warn("⚠️ OpenAI failed. Falling back to OpenRouter...");
  }

  // 2️⃣ Fallback to OpenRouter
  try {
    const res = await openRouterClient.chat.completions.create({
      model: process.env.OPENROUTER_MODEL!,
      messages: [{ role: "user", content: prompt }],
      temperature: 0
    });

    return res.choices[0].message.content!;
  } catch (openRouterError) {
    console.error("❌ OpenRouter also failed.");
    throw new Error(
      "AI providers unavailable (OpenAI + OpenRouter both failed)"
    );
  }
};
