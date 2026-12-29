import express from "express";
import pg from "pg";
import { connection } from "../db/connection.mjs";
import { createApp } from "./app";

const db = new pg.Pool(
  connection(process.env.NODE_ENV === "test" ? "sweety_test" : "sweety"),
);
const server = express();
if (process.env.SERVE_CLIENT === "true")
  server.use(express.static("client/dist"));
server.use(createApp(db));
server.listen(3000, process.env.LISTEN_HOST || "127.0.0.1");
