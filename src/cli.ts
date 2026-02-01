import { DataBash } from "./core/DataBash";
import { parse } from "ts-command-line-args";

interface Args {
  prompt: string;
  rows?: number;
  plan?: string;
  auto?: boolean;
}

const args = parse<Args>({
  prompt: { type: String, alias: "p", description: "Natural language prompt" },
  rows: { type: Number, alias: "n", optional: true, description: "Max rows to return" },
  plan: { type: String, alias: "P", optional: true, description: "Plan JSON to use instead of AI" },
  auto: { type: Boolean, alias: "a", optional: true, description: "Set AUTO_TRY_COMMON_CREDS=1 for XAMPP detection" }
});

(async () => {
  if (args.plan) process.env.PLAN_JSON = args.plan;
  if (args.auto) process.env.AUTO_TRY_COMMON_CREDS = "1";

  try {
    const rows = await DataBash.retrieveRows(args.prompt, args.rows ?? 100);
    console.log(JSON.stringify(rows, null, 2));
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  } finally {
    // close db
    try { const { closeDb } = await import("./db/connection"); await closeDb(); } catch(_){}
  }
})();