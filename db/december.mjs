// Synthetic values, ordered by day, then fasting, breakfast, lunch and dinner.
const december = [
  [87, 114, 126, 120],
  [92, 122, 134, 128],
  [85, 108, 119, 116],
  [94, 128, 142, 133],
  [89, 118, 127, 124],
  [91, 116, 131, 129],
  [84, 105, 122, 115],
  [90, 120, 136, 125],
  [88, 113, 125, 121],
  [93, 124, 138, 130],
  [96, 132, 148, 141],
  [91, 119, 132, 127],
  [86, 112, 124, 118],
  [89, 117, 128, 122],
  [87, 110, 123, 119],
  [88, 116, 128, 124],
];

export async function fillDecember(db, email) {
  const { rows } = await db.query("SELECT id FROM users WHERE email=$1", [
    email.trim().toLowerCase(),
  ]);
  if (!rows.length)
    throw new Error("Account not found. Check the sign-in email and database.");
  const values = december.flat();
  const result = await db.query(
    `
    INSERT INTO readings (user_id, reading_date, slot, glucose)
    SELECT $1, day, slot, glucose
    FROM (
      SELECT DATE '2026-12-15' + ((n-1)/4)::int AS day,
             (n-1)%4 AS slot, glucose
      FROM unnest($2::int[]) WITH ORDINALITY AS sample(glucose,n)
    ) AS samples
    WHERE day <= (now() AT TIME ZONE 'Asia/Kolkata')::date
    ON CONFLICT (user_id,reading_date,slot) DO NOTHING
    RETURNING id`,
    [rows[0].id, values],
  );
  return result.rowCount;
}
