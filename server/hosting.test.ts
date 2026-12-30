import { test } from "node:test";
import assert from "node:assert/strict";
import { connection, hostedConnection } from "../db/connection.mjs";

test("Require verified TLS for managed PostgreSQL even with URL overrides", () => {
  const config = hostedConnection(
    "postgresql://demo:example@db.example.test/sweety?sslmode=disable&channel_binding=require",
  );
  assert.deepEqual(config.ssl, { rejectUnauthorized: true });
  assert.equal(config.enableChannelBinding, true);
  assert.equal(new URL(config.connectionString).search, "");
});
test("A test pool never uses the production URL", () => {
  const config = connection("sweety_test", {
    DATABASE_URL: "postgresql://demo:example@db.example.test/live",
  } as NodeJS.ProcessEnv);
  assert.equal("connectionString" in config, false);
  assert.equal("database" in config && config.database, "sweety_test");
});
test("Vercel requires configuration and malformed URLs stay out of errors", () => {
  assert.throws(
    () => connection("sweety", { VERCEL: "1" } as NodeJS.ProcessEnv),
    /dedicated/,
  );
  assert.throws(
    () => hostedConnection("private-example"),
    /^Error: Invalid PostgreSQL URL$/,
  );
});
