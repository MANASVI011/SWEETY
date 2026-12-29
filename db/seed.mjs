import bcrypt from "bcrypt";
import pg from "pg";
import { connection } from "./connection.mjs";
const db = new pg.Client(
  connection(process.env.NODE_ENV === "test" ? "sweety_test" : "sweety"),
);
await db.connect();
try {
  await db.query("BEGIN");
  const { rows } = await db.query(
    "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
    ["Maya", "maya2026@example.test", await bcrypt.hash("DemoOnly42!", 12)],
  );
  if (rows.length) {
    const day = new Date().toLocaleDateString("sv-SE", {
      timeZone: "Asia/Kolkata",
    });
    for (const [date, values] of [
      [day, [80, 100, 120, 130]],
      ["2026-10-15", [80, 100, 120, 130]],
      ["2026-10-01", [90, 115]],
      ["2026-09-01", [82, 101]],
      ["2026-09-30", [110, 127]],
    ]) {
      for (const [slot, value] of values.entries())
        await db.query(
          "INSERT INTO readings(user_id,reading_date,slot,glucose) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
          [rows[0].id, date, slot, value],
        );
    }
  } else console.log("Demo email already exists. No changes made.");
  await db.query("COMMIT");
} finally {
  await db.end();
}
