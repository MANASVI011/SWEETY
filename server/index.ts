import pg from "pg";
import { connection } from "../db/connection.mjs";
import { createApp } from "./app";

const db = new pg.Pool(
  connection(process.env.NODE_ENV === "test" ? "sweety_test" : "sweety"),
);
createApp(db).listen(3000, "127.0.0.1");
