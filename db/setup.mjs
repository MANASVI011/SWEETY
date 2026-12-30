if (process.env.DATABASE_URL)
  throw new Error("Local command only. Use a local .env without DATABASE_URL.");
import pg from "pg";
import { readFile } from "node:fs/promises";
import { connection } from "./connection.mjs";

const client = new pg.Client(connection("sweety"));
await client.connect();
try {
  const result = await client.query(
    "SELECT 1 FROM pg_database WHERE datname='sweety_test'",
  );
  if (!result.rowCount)
    await client.query(await readFile("db/init.sql", "utf8"));
  console.log("Development and test databases ready");
} finally {
  await client.end();
}
const schema = await readFile("db/schema.sql", "utf8");
for (const name of ["sweety", "sweety_test"]) {
  const db = new pg.Client(connection(name));
  await db.connect();
  try {
    await db.query(schema);
  } finally {
    await db.end();
  }
}
