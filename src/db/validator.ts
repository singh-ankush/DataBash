import { TableSchema } from "./schema";

export const validateQueryPlan = (
  plan: any,
  schema: TableSchema[]
) => {
  if (!plan || !plan.table) throw new Error("Invalid plan: missing table");

  // Find table case-insensitively and normalize plan to schema casing
  const table = schema.find(t => t.table.toLowerCase() === plan.table.toLowerCase());
  if (!table) throw new Error("Invalid table");

  // Normalize plan.table to actual schema table name
  plan.table = table.table;

  const colsLower = table.columns.map(c => c.toLowerCase());

  // Normalize and validate select columns
  plan.select = plan.select.map((col: string) => {
    const idx = colsLower.indexOf(col.toLowerCase());
    if (idx === -1) throw new Error(`Invalid column: ${col}`);
    return table.columns[idx];
  });

  // Normalize and validate condition columns and operators
  for (const cond of plan.conditions) {
    const idx = colsLower.indexOf(cond.column.toLowerCase());
    if (idx === -1) throw new Error(`Invalid condition column: ${cond.column}`);
    cond.column = table.columns[idx];

    if (!["=", ">", "<", ">=", "<="].includes(cond.operator))
      throw new Error("Invalid operator");
  }
};
