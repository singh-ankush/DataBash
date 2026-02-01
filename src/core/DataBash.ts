import { loadSchema } from "../db/schema";
import { validateQueryPlan } from "../db/validator";
import { buildSQL } from "./sqlBuilder";
import { buildPrompt } from "../ai/prompt";
import { parseAIResponse } from "../ai/parser";
import { getChatCompletion } from "../ai/getCompletion";
import { db } from "../db/connection";

export class DataBash {
  static async retrieveInfo(userPrompt: string, options?: { planJson?: string; showPlan?: boolean }) {
    const schema = await loadSchema();

    const schemaText = schema
      .map(t => `Table ${t.table}: ${t.columns.join(", ")}`)
      .join("\n");

    const finalPrompt = buildPrompt(schemaText, userPrompt);

    let plan: any;

    if (options?.planJson) {
      plan = JSON.parse(options.planJson);
    } else {
      try {
        const aiResponse = await getChatCompletion(finalPrompt);
        plan = parseAIResponse(aiResponse);
      } catch (err) {
        console.warn("⚠️ AI planning failed, falling back to deterministic planner:", (err as any).message || err);
        plan = this.deterministicPlan(schema, userPrompt);
      }
    }

    if (options?.showPlan || process.env.DEBUG_PLAN === "1") {
      console.log("Plan:", JSON.stringify(plan, null, 2));
    }

    validateQueryPlan(plan, schema);

    const { sql, values } = buildSQL(plan);
    const [rows] = await db.query(sql, values);

    // For mysql2, 'rows' is usually an array of row objects:
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : undefined;
  }

  /**
   * Retrieve multiple rows for a prompt. Will use plan.limit if provided by AI,
   * otherwise will use `maxRows` as the limit to avoid unbounded queries.
   */
  static async retrieveRows(userPrompt: string, maxRows = 100, options?: { planJson?: string; showPlan?: boolean }) {
    const schema = await loadSchema();

    const schemaText = schema
      .map(t => `Table ${t.table}: ${t.columns.join(", ")}`)
      .join("\n");

    const finalPrompt = buildPrompt(schemaText, userPrompt);

    let plan: any;

    if (options?.planJson) {
      plan = JSON.parse(options.planJson);
    } else {
      try {
        const aiResponse = await getChatCompletion(finalPrompt);
        plan = parseAIResponse(aiResponse);
      } catch (err) {
        console.warn("⚠️ AI planning failed, falling back to deterministic planner:", (err as any).message || err);
        plan = this.deterministicPlan(schema, userPrompt);
      }
    }

    if (options?.showPlan || process.env.DEBUG_PLAN === "1") {
      console.log("Plan:", JSON.stringify(plan, null, 2));
    }

    validateQueryPlan(plan, schema);

    // If AI did not provide a limit, use a safe default (maxRows)
    plan.limit = plan.limit ?? maxRows;

    const { sql, values } = buildSQL(plan);
    const [rows] = await db.query(sql, values);

    return Array.isArray(rows) ? rows : [];
  }

  // Deterministic planner used when AI providers are unavailable or fail.
  // This is intentionally simple and only handles common numeric comparisons
  // and table/column inference from schema and prompt.
  private static deterministicPlan(schema: any[], prompt: string) {
    const lower = prompt.toLowerCase();

    // Find numeric comparison like "above 5" or "greater than 5"
    const numMatch = lower.match(/(above|greater than|over)\s+(\d+)/i);
    const operator = numMatch ? ">" : undefined;
    const value = numMatch ? Number(numMatch[2]) : undefined;

    // Heuristic column candidates
    const numericCandidates = ["quantity", "qty", "amount", "count", "total", "price"];

    // Find a table that has a numeric-looking column mentioned in prompt or by candidate list
    let chosenTable = schema[0];
    let chosenColumn: string | null = null;

    // Prefer table names mentioned in the prompt
    for (const t of schema) {
      if (lower.includes(t.table.toLowerCase())) {
        chosenTable = t;
        break;
      }
    }

    // Try to find explicit column mention
    for (const t of schema) {
      for (const c of t.columns) {
        if (lower.includes(c.toLowerCase())) {
          chosenTable = t;
          chosenColumn = c;
          break;
        }
      }
      if (chosenColumn) break;
    }

    // Otherwise pick a numeric candidate column if present
    if (!chosenColumn) {
      for (const c of chosenTable.columns) {
        if (numericCandidates.includes(c.toLowerCase())) {
          chosenColumn = c;
          break;
        }
      }
    }

    // As a final fallback, pick the first non-id column
    if (!chosenColumn) {
      chosenColumn = chosenTable.columns.find((c: string) => c.toLowerCase() !== "id") || chosenTable.columns[0];
    }

    const plan: any = {
      table: chosenTable.table,
      select: chosenTable.columns.slice(0, 3),
      conditions: [],
      limit: 100
    };

    if (operator && value !== undefined && chosenColumn) {
      plan.conditions.push({ column: chosenColumn, operator, value });
    }

    return plan;
  }
}

