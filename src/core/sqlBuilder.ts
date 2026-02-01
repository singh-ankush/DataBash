export const buildSQL = (plan: any) => {
  const hasConditions = plan.conditions?.length > 0;

  const where = hasConditions
    ? `WHERE ${plan.conditions
        .map((c: any) => `${c.column} ${c.operator} ?`)
        .join(" AND ")}`
    : "";

  const baseSql = `
    SELECT ${plan.select.join(", ")}
    FROM ${plan.table}
  `.trim();

  const fullSql = `
    ${baseSql}
    ${where}
    LIMIT ${plan.limit ?? 1}
  `.trim();

  return {
    sql: fullSql,
    baseSql,
    values: plan.conditions.map((c: any) => c.value),
  };
};
