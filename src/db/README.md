# src/db/ - Database Layer

Manages database schema, validation, and connection pooling.

## Files

- **connection.ts** - MySQL connection pool (mysql2/promise)
- **schema.ts** - Schema loading and in-memory caching
- **validator.ts** - Query plan validation (table, columns, operators)

## Flow

```
Load Schema → Cache → Validate Table → Validate Columns → Validate Operators
```

## Schema Caching

The database schema is cached in memory after first load:

```typescript
let schemaCache: TableSchema[] | null = null;

export const loadSchema = async (): Promise<TableSchema[]> => {
  if (schemaCache) return schemaCache;
  // ... fetch from DB
  schemaCache = schema;
  return schema;
};
```

**When to invalidate:**
- On deployment (restart process)
- After schema changes in database
- Cache is memory-only; no persistence

## Validation Layers

Three checks run before SQL execution:

1. **Table Validation** - `plan.table` must exist in schema
2. **Column Validation** - All `select` and `conditions` columns must exist
3. **Operator Validation** - Only `=, >, <, >=, <=` allowed

All three are **required**—no shortcuts.

## Adding New Operators

To support new operators (e.g., `LIKE`, `IN`):
1. Update validator.ts - add to allowed list
2. Update prompt.ts - add to AI instructions
3. Deploy together—both files must change simultaneously

## Environment Variables

```env
DB_HOST=localhost
DB_USER=root
DB_PASS=password
DB_NAME=mydb
```
