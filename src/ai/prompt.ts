export const buildPrompt = (schema: string, userInput: string) => `
You are a database query planner.

Database schema:
${schema}

Rules:
- Use only the tables and columns provided in the schema.
- No SQL
- No explanations

User request:
"${userInput}"
`;
