import { Router } from "express";
import { z } from "zod";
import type { Pool } from "pg";

const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
const date = z.iso
  .date()
  .refine((d) => d >= "0001-02-01", "Choose a valid calendar date.")
  .refine((d) => d <= today(), "Date cannot be in the future.");
const reading = z.object({
  date,
  slot: z.number().int().min(0).max(3),
  value: z
    .number({ error: "Please enter a glucose value." })
    .refine(
      (v) => Number.isInteger(v) && v >= 40 && v <= 600,
      "Enter a whole number from 40 to 600 mg/dl.",
    ),
});
const id = z.coerce.number().int().positive().max(2147483647);
const fields = "id,reading_date::text as date,slot,glucose as value";
export function readings(db: Pool) {
  const router = Router();
  for (const method of ["post", "patch"] as const) {
    router[method](
      method === "post" ? "/readings" : "/readings/:id",
      async (req, res) => {
        const { date, slot, value } = reading.parse(req.body);
        const user = res.locals.user.id;
        const key =
          method === "patch"
            ? id.parse("id" in req.params ? req.params.id : undefined)
            : null;
        try {
          const result =
            key === null
              ? await db.query(
                  "INSERT INTO readings(user_id,reading_date,slot,glucose) VALUES($1,$2,$3,$4) RETURNING " +
                    fields,
                  [user, date, slot, value],
                )
              : await db.query(
                  "UPDATE readings SET reading_date=$2,slot=$3,glucose=$4 WHERE user_id=$1 AND id=$5 RETURNING " +
                    fields,
                  [user, date, slot, value, key],
                );
          if (!result.rowCount)
            return res.status(404).json({ error: "Reading not found." });
          res.status(key === null ? 201 : 200).json(result.rows[0]);
        } catch (e: any) {
          if (e.code !== "23505") throw e;
          const result = await db.query(
            "SELECT id FROM readings WHERE user_id=$1 AND reading_date=$2 AND id IS DISTINCT FROM $3",
            [user, date, key],
          );
          res.status(409).json({
            error:
              result.rowCount === 4
                ? "You can add only 4 readings per day."
                : "This slot already has a reading for that date.",
          });
        }
      },
    );
  }
  router.delete("/readings/:id", async (req, res) => {
    const result = await db.query(
      "DELETE FROM readings WHERE user_id=$1 AND id=$2",
      [
        res.locals.user.id,
        id.parse("id" in req.params ? req.params.id : undefined),
      ],
    );
    if (!result.rowCount)
      return res.status(404).json({ error: "Reading not found." });
    res.json({});
  });
  router.get(["/reports", "/readings"], async (req, res) => {
    const selected = date.parse(req.query.date);
    const type =
      req.path === "/readings"
        ? "daily"
        : z.enum(["daily", "mtd", "monthly"]).parse(req.query.type);
    let start = type === "daily" ? selected : selected.slice(0, 7) + "-01";
    let end = selected;
    if (type === "monthly") {
      const last = new Date(start + "T00:00:00Z");
      last.setUTCDate(0);
      end = last.toISOString().slice(0, 10);
      start = end.slice(0, 7) + "-01";
    }
    const { rows } = await db.query(
      "SELECT " +
        fields +
        " FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date,slot",
      [res.locals.user.id, start, end],
    );
    if (req.path === "/readings") return res.json(rows);
    const values = rows.map((r) => r.value);
    const count = values.length;
    res.json({
      start,
      end,
      count,
      items: rows,
      min: count ? Math.min(...values) : null,
      max: count ? Math.max(...values) : null,
      avg: count
        ? Math.round((values.reduce((a, b) => a + b, 0) * 10) / count) / 10
        : null,
    });
  });
  return router;
}
