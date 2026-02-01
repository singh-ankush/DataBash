export const parseAIResponse = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Invalid AI response format");
  }
};
