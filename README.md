# DataBash

**Natural Language to SQL Translation Pipeline**

Convert user prompts directly to database queries using AI-powered query planning and validation.

---

## Overview

DataBash is a TypeScript-based system that:
1. **Accepts natural language prompts** from users
2. **Loads database schema** from MySQL/MariaDB
3. **Uses AI** (OpenAI or OpenRouter) to generate structured query plans
4. **Validates** table, column, and operator constraints
5. **Executes SQL** with parameterized queries for security
6. **Returns** the first result row

## Architecture

```
User Prompt → Schema Loading → AI Planning → Validation → SQL Execution → Result
```

The pipeline is **strictly linear**—each stage handles one responsibility with no fallback parsing.

## Getting Started

### Prerequisites
- Node.js 18+
- MySQL 5.7+ or MariaDB
- OpenAI API key or OpenRouter API key

### Installation

```bash
npm install
```

### Configuration

Create a `.env` file:

```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASS=your_password
DB_NAME=your_database

# AI Providers
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

OPENROUTER_API_KEY=sk-or-...
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_MODEL=openai/gpt-4-turbo-preview
```

### Build & Run

```bash
npm run build
```

This compiles TypeScript to `dist/` folder.

## Usage

```typescript
import { DataBash } from './dist/core/DataBash';

const result = await DataBash.retrieveInfo('Show me the user with email admin@example.com');
console.log(result); // { id: 1, email: 'admin@example.com', name: 'Admin' }
```

### Quick developer commands
- Run the example (uses environment variables in `.env`):

  ```bash
  npm run example
  ```

- Run example in development mode (auto-try XAMPP creds; uses AI plan when available, otherwise deterministic fallback):

  ```bash
  npm run example:dev
  ```

> Tip: To avoid external AI calls during development, pass a plan via `--plan` to the CLI or set `PLAN_JSON` as an environment variable.

- Use the dev CLI to run a natural-language prompt (auto-try fallback with `-a`):

  ```bash
  npm run cli -- --prompt "Get orders where quantity is above 5" --rows 10 --auto
  ```

## Project Structure

```
src/
├── core/
│   ├── DataBash.ts          # Main orchestrator
│   └── sqlBuilder.ts        # SQL generation with parameterized queries
├── ai/
│   ├── prompt.ts            # AI prompt engineering (JSON format spec)
│   ├── getCompletion.ts     # Dual-provider fallback (OpenAI → OpenRouter)
│   ├── parser.ts            # JSON parsing (strict, no recovery)
│   └── client.ts            # AI provider initialization
├── db/
│   ├── connection.ts        # MySQL connection pool
│   ├── schema.ts            # Schema loading & caching
│   └── validator.ts         # Query plan validation
└── index.ts                 # Public exports
```

## Key Design Decisions

### 1. Strict Linear Pipeline
No error recovery or fallback parsing—invalid AI responses fail loudly. This ensures predictable behavior.

### 2. Dual AI Provider Strategy
OpenAI primary → OpenRouter fallback for production reliability. Both configured via environment variables.

### 3. Schema Caching
Database schema is cached in memory after first load. Reset on deployment for schema changes.

### 4. Parameterized Queries
All user input uses `?` placeholders. Never interpolates values directly into SQL.

### 5. Single-Row Returns (Default)
By design, `retrieveInfo()` returns the first matching row or `undefined`, keeping the normal usage concise. If you need multiple rows, use `retrieveRows()` which returns an array of matching rows and uses the plan's `limit` if provided, otherwise a safe default limit (100).

## AI Response Format

The AI must respond with **JSON only**:

```json
{
  "table": "users",
  "select": ["id", "email", "name"],
  "conditions": [
    { "column": "email", "operator": "=", "value": "admin@example.com" }
  ],
  "limit": 1
}
```

**Supported operators**: `=`, `>`, `<`, `>=`, `<=`

## Validation Layers

Before SQL execution, three validation checks run:
1. **Table exists** in schema
2. **All columns** (SELECT + conditions) exist in table
3. **All operators** are in allowed list

## Build & Development

- **Build**: `npm run build`
- **Main entry**: `dist/index.js`
- **Type definitions**: `dist/index.d.ts` (auto-generated)

## Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `DB_HOST` | ✓ | MySQL host |
| `DB_USER` | ✓ | MySQL user |
| `DB_PASS` | ✓ | MySQL password |
| `DB_NAME` | ✓ | Database name |
| `DATABASE` | ✓ | Database type: `mysql` or `oracle` (controls connection & metadata queries) |
| `DB_CONNECT_STRING` |  | Optional (Oracle): full connect string, e.g. `host:port/service` |
| `AUTO_TRY_COMMON_CREDS` |  | Optional: set to `1` to attempt common local XAMPP/MySQL credentials automatically if env credentials fail |
| `OPENAI_API_KEY` | ✓ | OpenAI authentication |
| `OPENAI_MODEL` | ✓ | OpenAI model (e.g., `gpt-4o-mini`) |
| `OPENROUTER_API_KEY` | ✓ | OpenRouter fallback key |
| `OPENROUTER_BASE_URL` | ✓ | OpenRouter API endpoint |
| `OPENROUTER_MODEL` | ✓ | OpenRouter model name |

## Author

**Ankush Singh**

## License

MIT
