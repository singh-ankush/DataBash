# src/core/ - Core Pipeline

Orchestrates the natural language to SQL translation and executes queries.

## Files

- **DataBash.ts** - Main class with `retrieveInfo()` method (orchestrator)
- **sqlBuilder.ts** - Converts query plan to parameterized SQL

## Flow

```
Prompt → Schema Load → AI Plan → Validate → Build SQL → Execute → Return First Row
```

## Key Constraints

- **Single-row returns** - Always returns first row or `undefined`
- **Parameterized queries** - Uses `?` placeholders; values passed separately
- **No SELECT/FROM dynamization** - Table and columns hardcoded from plan
- **AND-chained conditions** - Multiple WHERE conditions joined by AND

## Example

```typescript
const plan = {
  table: "users",
  select: ["id", "name"],
  conditions: [
    { column: "email", operator: "=", value: "user@example.com" }
  ],
  limit: 1
};

buildSQL(plan) returns:
{
  sql: "SELECT id, name FROM users WHERE email = ? LIMIT 1",
  values: ["user@example.com"]
}
```

## No Multi-Row Support

DataBash is designed for single-result queries. To fetch multiple rows, adjust the AI prompt's `limit` parameter during development.
