import "dotenv/config";

type DBClient = {
  type: string;
  query: (sql: string, values?: any[]) => Promise<any>;
};

const DB_TYPE = (process.env.DATABASE || process.env.DB_TYPE || "mysql").toLowerCase();

let db: DBClient;

// Shared pool promise across MySQL/Oracle branches so closeDb() can access it
let poolPromise: Promise<any> | null = null;

if (DB_TYPE === "mysql") {
  const mysql = require("mysql2/promise");

  // We'll create pools lazily and test connection before using. If the env-provided
  // credentials fail and AUTO_TRY_COMMON_CREDS=1, we'll try a small list of common
  // local XAMPP credentials to help auto-detect local dev setups.

  // Helper that creates a pool and verifies the connection. It returns the pool only
  // after the test query succeeds, ensuring we don't keep a dangling pool on failure.
  // Helper that creates a MySQL pool and verifies the connection.
  // If the test query fails we explicitly close the pool to avoid leaving
  // dangling connections that keep the Node process alive.
  const tryCreatePool = async (config: any) => {
    const pool = mysql.createPool(config);
    try {
      // Test connection – if this throws we will discard the pool.
      await pool.query("SELECT 1");
      return pool;
    } catch (e) {
      // Ensure the partially‑initialized pool is closed before propagating the error.
      try {
        if (typeof pool.end === "function") {
          await pool.end();
        }
      } catch (_) {
        // ignore secondary errors during cleanup
      }
      throw e;
    }
  };

  const initPool = async () => {
    const baseConfig = {
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      connectionLimit: 10
    };

    // First try the credentials supplied via environment variables.
    try {
      const pool = await tryCreatePool(baseConfig);
      poolPromise = Promise.resolve(pool);
      console.log("✅ MySQL connected using environment credentials.");
      return;
    } catch (err) {
      if (err && typeof err === "object" && "message" in err) {
        console.warn("⚠️ Failed to connect with env credentials:", (err as any).message);
      } else {
        console.warn("⚠️ Failed to connect with env credentials:", err);
      }
    }

    // Optionally try common local credentials (XAMPP defaults)
    if (process.env.AUTO_TRY_COMMON_CREDS === "1") {
      const candidates = [
        { user: "root", password: "", host: process.env.DB_HOST || "localhost" },
        { user: "root", password: "root", host: process.env.DB_HOST || "localhost" },
        { user: "root", password: "xampp", host: process.env.DB_HOST || "localhost" },
        { user: "databash", password: "strongpw", host: process.env.DB_HOST || "localhost" }
      ];

      for (const c of candidates) {
        try {
          const cfg = { ...baseConfig, user: c.user, password: c.password, host: c.host };
          const pool = await tryCreatePool(cfg);
          poolPromise = Promise.resolve(pool);
          console.log(`✅ MySQL connected using fallback credentials: ${c.user}@${c.host}`);
          return;
        } catch (_) {
          // continue trying other candidates
        }
      }
    }

    // If we get here and poolPromise hasn't been set, throw an error so callers see the failure.
    if (!poolPromise) throw new Error("Unable to establish MySQL connection with provided credentials or fallbacks.");
  };

  // Lazy initialization: attempt to init when the first query is made. This avoids
  // module-load-time errors and gives the caller a clear failure when the DB is unreachable.
  db = {
    type: "mysql",
    query: async (sql: string, values?: any[]) => {
      if (!poolPromise) {
        try {
          await initPool();
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          throw new Error(`MySQL initialization failed: ${message}`);
        }
      }

      const pool = await poolPromise!;
      if (!pool) throw new Error("MySQL pool not initialized");

      if (typeof pool.query !== "function") {
        throw new Error("MySQL pool does not expose a query() function");
      }

      return pool.query(sql, values);
    }
  };
} else {
  // Oracle support
  const oracledb = require("oracledb");

  // build connect string (allow DB_CONNECT_STRING override)
  const connectString = process.env.DB_CONNECT_STRING || `${process.env.DB_HOST}/${process.env.DB_NAME}`;

  // create pool promise so we can initialize asynchronously
  poolPromise = oracledb.createPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    connectString,
    poolMin: 0,
    poolMax: 10
  });

  const convertPlaceholders = (sql: string) => {
    let i = 0;
    return sql.replace(/\?/g, () => `:${++i}`);
  };

  db = {
    type: "oracle",
    query: async (sql: string, values?: any[]) => {
      const pool = await poolPromise;
      const conn = await pool.getConnection();
      try {
        const convertedSql = convertPlaceholders(sql);
        const binds = values || [];
        const result = await conn.execute(convertedSql, binds, { outFormat: oracledb.OUT_FORMAT_OBJECT });
        await conn.close();
        // return shape similar to mysql2: [rows, meta]
        return [result.rows, result];
      } catch (err) {
        try { await conn.close(); } catch (_) {}
        throw err;
      }
    }
  };
}

export const closeDb = async () => {
  try {
    if (!poolPromise) return;

    if (DB_TYPE === "mysql") {
      try {
        const pool = await poolPromise;
        if (pool && typeof pool.end === "function") {
          await pool.end();
        } else {
          console.warn("⚠️ MySQL pool is not available to close");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn("⚠️ Error closing MySQL pool:", message);
      } finally {
        poolPromise = null;
      }
    } else {
      // Oracle
      try {
        const p = await poolPromise;
        if (p && p.close) {
          await p.close(0);
        } else {
          console.warn("⚠️ Oracle pool is not available to close");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn("⚠️ Error closing Oracle pool:", message);
      } finally {
        poolPromise = null;
      }
    }
  } finally {
    /* noop */
  }
};

// Graceful shutdown handlers so running the script with CTRL-C will exit cleanly
if (typeof process !== "undefined" && process && process.on) {
  const graceful = async () => {
    await closeDb();
    // allow default handlers to proceed
    process.exit(0);
  };

  process.on("SIGINT", graceful);
  process.on("SIGTERM", graceful);
}

export { db };
