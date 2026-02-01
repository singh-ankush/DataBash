import { DataBash } from "./src/core/DataBash";

(async () => {
  const { closeDb } = require("./src/db/connection");

  try {
    const result = await DataBash.retrieveInfo(
      "Get orders where quantity is above 5"
    );

    console.log("Result:", result);
  } catch (err) {
    console.error("Error:", err);
    process.exitCode = 1;
  } finally {
    try {
      await closeDb();
    } catch (_) {}
  }
})();