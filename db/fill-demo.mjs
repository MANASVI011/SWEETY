if (process.env.DATABASE_URL)
  throw new Error("Local command only. Use a local .env without DATABASE_URL.");
import { createInterface } from "node:readline/promises";
import pg from "pg";
import { connection } from "./connection.mjs";
import { fillDecember } from "./december.mjs";

const prompt = createInterface({
  input: process.stdin,
  output: process.stdout,
});
const db = new pg.Client(
  connection(process.env.NODE_ENV === "test" ? "sweety_test" : "sweety"),
);
try {
  const email = await prompt.question("Existing Sweety demo account email: ");
  const confirm = await prompt.question(
    "Use fictional data only. Fill empty slots for 15–30 Dec 2026 on this account? Type yes to proceed: ",
  );
  if (confirm.trim().toLowerCase() === "yes") {
    await db.connect();
    console.log(
      "Added %d fictional readings. Existing readings unchanged.",
      await fillDecember(db, email),
    );
  } else console.log("Cancelled. No changes made.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  prompt.close();
  await db.end();
}
