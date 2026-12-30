import { readings } from "./readings.js";
import bcrypt from "bcrypt";
import cookieParser from "cookie-parser";
import { z } from "zod";
import { randomBytes, createHash } from "node:crypto";
import type { ErrorRequestHandler } from "express";
import express from "express";
import type { Pool } from "pg";

export function createApp(db: Pool) {
  const app = express();
  app.use(express.json());
  app.get("/api/health", async (_req, res) => {
    try {
      await db.query("SELECT id FROM users LIMIT 0");
      res.json({ status: "ready" });
    } catch {
      res.status(503).json({ status: "unavailable" });
    }
  });
  app.use(cookieParser());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method !== "GET" &&
      (!req.is("application/json") ||
        req.get("sec-fetch-site") === "cross-site")
    ) {
      return res
        .status(403)
        .json({ error: "Use the Sweety app to make changes." });
    }
    next();
  });
  const login = z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z
      .string()
      .min(1)
      .refine((p) => Buffer.byteLength(p) <= 72, "Password exceeds 72 bytes."),
  });
  const register = login.extend({
    name: z.string().trim().min(1).max(80),
    password: login.shape.password.refine(
      (p) => p.length >= 8,
      "Use at least 8 characters.",
    ),
  });
  const digest = (token: string) =>
    createHash("sha256").update(token).digest("hex");
  for (const action of ["register", "login"]) {
    app.post("/api/auth/" + action, async (req, res) => {
      const { email, password } = login.parse(req.body);
      let user;
      if (action === "register") {
        const { name } = register.parse(req.body);
        user = (
          await db.query(
            "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name",
            [name, email, await bcrypt.hash(password, 12)],
          )
        ).rows[0];
        if (!user)
          return res.status(409).json({ error: "Email already registered." });
      } else {
        user = (await db.query("SELECT * FROM users WHERE email=$1", [email]))
          .rows[0];
        if (!user || !(await bcrypt.compare(password, user.password_hash)))
          return res
            .status(401)
            .json({ error: "Incorrect email or password." });
      }
      const token = randomBytes(32).toString("hex");
      await db.query("INSERT INTO sessions(digest,user_id) VALUES($1,$2)", [
        digest(token),
        user.id,
      ]);
      res
        .cookie("sid", token, {
          httpOnly: true,
          secure:
            process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
          sameSite: "strict",
          maxAge: 604800000,
        })
        .json({ name: user.name });
    });
  }
  app.post("/api/auth/logout", async (req, res) => {
    await db.query("DELETE FROM sessions WHERE digest=$1", [
      digest(req.cookies.sid || ""),
    ]);
    res.clearCookie("sid").json({});
  });
  app.use(async (req, res, next) => {
    const { rows } = await db.query(
      "SELECT id,name FROM users JOIN sessions ON users.id=sessions.user_id WHERE digest=$1 AND expires_at>now()",
      [digest(req.cookies.sid || "")],
    );
    if (!rows.length)
      return res.status(401).json({ error: "Sign in to continue." });
    res.locals.user = rows[0];
    next();
  });
  app.get("/api/auth/me", (_, res) => res.json({ name: res.locals.user.name }));
  app.use("/api", readings(db));
  const errors: ErrorRequestHandler = (err, req, res, next) => {
    if (err instanceof z.ZodError)
      return res.status(400).json({ error: err.issues[0].message });
    if (err.status === 400)
      return res.status(400).json({ error: "Invalid request." });
    res.status(500).json({ error: "Something went wrong. Please try again." });
  };
  app.use(errors);
  return app;
}
