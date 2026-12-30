import pg from "pg";
import { connection } from "../db/connection.mjs";
import { createApp } from "./app.js";

const db = new pg.Pool({
  ...connection(process.env.NODE_ENV === "test" ? "sweety_test" : "sweety"),
  max: process.env.VERCEL ? 3 : 10,
  idleTimeoutMillis: 10000,
  allowExitOnIdle: true,
});
db.on("error", () => console.error("PostgreSQL idle connection closed."));
export const app = createApp(db);
