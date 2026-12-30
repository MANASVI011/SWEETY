import { fillDecember } from "./december.mjs";
import bcrypt from "bcrypt";

// Public, fictional reviewer credentials. Never use these for a database role.
export async function seedDemo(db) {
  const email = "user@example.test";
  const demo = await db.query(
    "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id",
    ["Sweety Demo", email, await bcrypt.hash("12345678", 12)],
  );
  if (!demo.rowCount) {
    console.log("Reviewer email already exists. No account or reading changed.");
    return;
  }
  await fillDecember(db, email);
  // The December previous-month report should show a chart, too.
  await db.query(
    `INSERT INTO readings(user_id,reading_date,slot,glucose)
     SELECT $1,day,slot,glucose FROM (VALUES
        (DATE '2026-11-01',0,86),(DATE '2026-11-01',1,114),
        (DATE '2026-11-30',2,126),(DATE '2026-11-30',3,122)
     ) AS samples(day,slot,glucose)
     WHERE day <= (now() AT TIME ZONE 'Asia/Kolkata')::date`,
    [demo.rows[0].id],
  );
  console.log("Created one fictional reviewer account.");
}
