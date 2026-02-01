# src/ai/ - AI Integration

Handles AI provider communication and query plan generation.

## Files

- **client.ts** - Initializes OpenAI and OpenRouter clients
- **getCompletion.ts** - Dual-provider strategy (OpenAI primary → OpenRouter fallback)
- **prompt.ts** - Builds the system prompt with schema and user request
- **parser.ts** - Parses AI JSON response (strict, no error recovery)

## Flow

```
Schema Text → buildPrompt() → getChatCompletion() → parseAIResponse() → Plan Object
```

## Key Constraints

- **Temperature: 0** - Always deterministic responses
- **JSON only** - AI must respond with valid JSON (no explanation)
- **No fallback parsing** - Invalid JSON throws error immediately
- **Strict format** - Plan object must have `table`, `select`, `conditions`, `limit`

## Extending Operators

To add a new operator (e.g., `LIKE`, `IN`):
1. Update prompt.ts - add to allowed operators list
2. Update validator.ts - add to validation check
3. Both files must be updated simultaneously—AI won't use operators it doesn't know

See ../README.md for full prompt format spec.
