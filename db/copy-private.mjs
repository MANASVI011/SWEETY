// Optional one-time Mac transfer. Never called by seed, build or deployment.
import pg from "pg";
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { connection, hostedConnection } from "./connection.mjs";

async function run() {
  if (
    process.env.VERCEL ||
    process.env.DATABASE_URL ||
    process.env.NODE_ENV === "test"
  ) {
    throw Error("Run only from your local development environment.");
  }
  const source = connection("sweety");
  if (!["127.0.0.1", "localhost", "::1"].includes(source.host))
    throw Error("Expected a local source.");
  const target = hostedConnection(process.env.PRIVATE_DATABASE_URL);
  const address = new URL(target.connectionString);
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    console.log(
      "This will copy local users, bcrypt hashes and readings, excluding active sessions.",
    );
    console.log("Destination:", address.hostname, address.pathname);
    if (
      (await prompt.question(
        "Check this is your separate EMPTY PRIVATE database. Type COPY to continue: ",
      )) !== "COPY"
    ) {
      console.log("Cancelled.");
      return;
    }
  } finally {
    prompt.close();
  }

  const local = new pg.Client(source);
  const remote = new pg.Client(target);
  await local.connect();
  try {
    await local.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await remote.connect();
    try {
      await remote.query("BEGIN");
      await remote.query("SET LOCAL search_path=public");
      await remote.query("SELECT pg_advisory_xact_lock(734912)");
      if (
        (
          await remote.query(
            "SELECT FROM pg_tables WHERE schemaname='public' LIMIT 1",
          )
        ).rowCount
      ) {
        console.error("Destination already contains tables. No data copied.");
        process.exitCode = 1;
        return;
      }
      await remote.query(
        await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
      );
      for (const [table, fields] of [
        ["users", "id,name,email,password_hash,created_at"],
        ["readings", "id,user_id,reading_date,slot,glucose"],
      ]) {
        let cursor = 0;
        let count = 0;
        while (true) {
          // Keep date-only values and timestamp precision through the JSON batch.
          const { rows } = await local.query(
            `SELECT id,row_to_json(batch)::text AS record FROM
            (SELECT ${fields} FROM ${table} WHERE id>$1 ORDER BY id LIMIT 500) batch`,
            [cursor],
          );
          if (!rows.length) break;
          const result = await remote.query(
            `INSERT INTO ${table} (${fields}) OVERRIDING SYSTEM VALUE
             SELECT ${fields} FROM json_populate_recordset(NULL::${table},$1::json)`,
            ["[" + rows.map((r) => r.record).join(",") + "]"],
          );
          count += result.rowCount;
          cursor = rows[rows.length - 1].id;
        }
        const original = await local.query(
          "SELECT count(*) AS n FROM " + table,
        );
        if (Number(original.rows[0].n) !== count) throw Error("Count mismatch");
        if (cursor)
          await remote.query(
            "SELECT setval(pg_get_serial_sequence($1,'id'),$2,true)",
            [table, cursor],
          );
        console.log(table, count, "rows checked");
      }
      await remote.query("COMMIT");
      console.log(
        "Private copy complete. Local records were not changed. Sign in again on the destination.",
      );
    } finally {
      // Disconnect rolls back an uncommitted transaction, including table creation.
      await remote.end();
    }
  } finally {
    await local.end();
  }
}
run().catch((e) => {
  console.error(
    "Transfer failed. Check local settings, the private destination URL and permissions.",
    e.code || "",
  );
  process.exitCode = 1;
});
