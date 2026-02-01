import { db } from "./connection";

export interface TableSchema {
  table: string;
  columns: string[];
}

let schemaCache: TableSchema[] | null = null;

export const loadSchema = async (): Promise<TableSchema[]> => {
  if (schemaCache) return schemaCache;

  const schema: TableSchema[] = [];

  if (db.type === "mysql") {
    const [tables] = await db.query(
      `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?`,
      [process.env.DB_NAME]
    );

    for (const t of tables) {
      const tableName = t.TABLE_NAME;

      const [cols] = await db.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
        [process.env.DB_NAME, tableName]
      );

      schema.push({
        table: tableName,
        columns: cols.map((c: { COLUMN_NAME: string }) => c.COLUMN_NAME)
      });
    }
  } else {
    // Oracle: use USER_TABLES and USER_TAB_COLUMNS
    const [tables] = await db.query(`SELECT TABLE_NAME FROM USER_TABLES`);

    for (const t of tables) {
      const tableName = t.TABLE_NAME;

      const [cols] = await db.query(
        `SELECT COLUMN_NAME FROM USER_TAB_COLUMNS WHERE TABLE_NAME = :tableName`,
        [tableName]
      );

      schema.push({
        table: tableName,
        columns: cols.map((c: { COLUMN_NAME: string }) => c.COLUMN_NAME)
      });
    }
  }

  schemaCache = schema;
  return schema;
};
