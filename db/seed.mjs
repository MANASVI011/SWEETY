import { seedDemo } from "./fixtures.mjs";
import pg from "pg";
import { connection } from "./connection.mjs";
if (process.env.DATABASE_URL && process.env.NODE_ENV !== "test") {
  throw new Error("Use the dedicated hosted setup command for cloud data.");
}
const db = new pg.Client(
  connection(process.env.NODE_ENV === "test" ? "sweety_test" : "sweety"),
);
await db.connect();
try {
  await db.query("BEGIN");
  await seedDemo(db);
  await db.query("COMMIT");
} finally {
  await db.end();
}
