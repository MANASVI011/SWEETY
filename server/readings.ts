import {
  today,
  slots,
  validValue,
  rangeError,
  missingError,
} from "../shared/readings.js";
import { Router } from "express";
import { z } from "zod";
import type { Pool } from "pg";

const date = z.iso
  .date()
  .refine((d) => d >= "0001-02-01", "Choose a valid calendar date.")
  .refine((d) => d <= today(), "Date cannot be in the future.");
const reading = z.object({
  date,
  slot: z.number().int().min(0).max(3),
  value: z.number({ error: missingError }).refine(validValue, rangeError),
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
                : slots[slot] + " already has a reading for this date.",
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
  router.get("/readings", async (req, res, next) => {
    if (
      req.query.date !== undefined &&
      req.query.page === undefined &&
      req.query.limit === undefined
    )
      return next();
    const pageNumber = z
      .string()
      .regex(/^[1-9]\d*$/)
      .transform(Number)
      .pipe(z.number().int().max(2147483647));
    const page = pageNumber.parse(req.query.page ?? "1");
    const limit = pageNumber
      .refine((n) => n <= 100, "Limit must be at most 100.")
      .parse(req.query.limit ?? "20");
    const selected =
      req.query.date === undefined ? null : date.parse(req.query.date);
    const { rows } = await db.query(
      `
 WITH owned AS (
 SELECT ${fields} FROM readings WHERE user_id=$1 AND ($2::date IS NULL OR reading_date=$2)
 ), entries AS (
 SELECT * FROM owned ORDER BY date DESC,slot LIMIT $3 OFFSET $4
 )
 SELECT (SELECT count(*)::int FROM owned) AS total,
 coalesce(json_agg(entries ORDER BY date DESC,slot),'[]') AS items FROM entries`,
      [res.locals.user.id, selected, limit, (page - 1) * limit],
    );
    res.json({ page, limit, ...rows[0] });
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
