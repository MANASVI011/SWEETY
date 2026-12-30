import pg from "pg";
import { readFile } from "node:fs/promises";
import { hostedConnection } from "./connection.mjs";
import { seedDemo } from "./fixtures.mjs";

async function prepare() {
  // Never connect a preview or pull request build to the production database.
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("Skipping database setup outside the production deployment.");
    return;
  }
  const runtime = hostedConnection(process.env.DATABASE_URL);
  const setup = hostedConnection(
    process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
  );
  const db = new pg.Client(setup);
  await db.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(734912)");
    await db.query("SET LOCAL search_path = public");
    const status = await db.query(`
      SELECT to_regclass('public.sweety_installation') IS NOT NULL AS installed,
        EXISTS (SELECT FROM pg_tables WHERE schemaname='public') AS occupied`);
    const { installed, occupied } = status.rows[0];
    if (!installed && occupied)
      throw new Error("Choose a new, empty database dedicated to Sweety.");
    if (!installed) {
      await db.query(
        await readFile(new URL("./schema.sql", import.meta.url), "utf8"),
      );
      await db.query(
        "CREATE TABLE sweety_installation (installed_at timestamptz DEFAULT now())",
      );
      await db.query("INSERT INTO sweety_installation DEFAULT VALUES");
      await seedDemo(db);
    }
    const role = decodeURIComponent(new URL(runtime.connectionString).username);
    if (role !== db.user) {
      const name = pg.escapeIdentifier(role);
      await db.query("GRANT USAGE ON SCHEMA public TO " + name);
      await db.query("GRANT SELECT, INSERT ON users TO " + name);
      await db.query("GRANT SELECT, INSERT, DELETE ON sessions TO " + name);
      await db.query(
        "GRANT SELECT, INSERT, UPDATE, DELETE ON readings TO " + name,
      );
      await db.query(
        "GRANT USAGE ON SEQUENCE users_id_seq, readings_id_seq TO " + name,
      );
    }
    await db.query("COMMIT");
  } finally {
    await db.end();
  }
  const check = new pg.Client(runtime);
  await check.connect();
  try {
    await check.query(
      "SELECT u.id,s.expires_at,r.slot FROM users u, sessions s, readings r LIMIT 0",
    );
    console.log("Sweety schema and runtime connection verified.");
  } finally {
    await check.end();
  }
}
prepare().catch((error) => {
  console.error(
    error.message.startsWith("Choose a new")
      ? error.message
      : "Sweety setup failed. Check the dedicated database URLs, TLS and permissions.",
    error.code || "",
  );
  process.exitCode = 1;
});
