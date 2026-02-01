import OpenAI from "openai";
import "dotenv/config";

export const openAIClient = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export const openRouterClient = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: process.env.OPENROUTER_BASE_URL
});
