import { fillDecember } from "./december.mjs";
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
  }
  const email = "manasvi.demo@example.test";
  const demo = await db.query(
    "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
    ["Manasvi Demo", email, await bcrypt.hash("SweetyDemo26!", 12)],
  );
  if (demo.rowCount) {
    await fillDecember(db, email);
    // Give the previous-month report two days without changing other accounts.
    await db.query(
      `INSERT INTO readings(user_id,reading_date,slot,glucose)
      SELECT $1,day,slot,glucose FROM (VALUES
        (DATE '2026-11-01',0,86),(DATE '2026-11-01',1,114),
        (DATE '2026-11-30',2,126),(DATE '2026-11-30',3,122)
      ) AS samples(day,slot,glucose)
      WHERE day <= (now() AT TIME ZONE 'Asia/Kolkata')::date`,
      [demo.rows[0].id],
    );
  }
  console.log(
    "Created %d demo accounts. Existing accounts left untouched.",
    rows.length + demo.rowCount,
  );
  await db.query("COMMIT");
} finally {
  await db.end();
}
