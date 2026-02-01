import { loadSchema } from "./src/db/schema";

(async () => {
  try {
    const s = await loadSchema();
    console.log(JSON.stringify(s, null, 2));
  } catch (err) {
    console.error("Error loading schema:", err);
  }
})();