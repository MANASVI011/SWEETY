import express from "express";
import pg from "pg";
import { connection } from "../db/connection.mjs";
import { createApp } from "./app";

const db = new pg.Pool(connection("sweety_test"));
express()
  .use(express.static("client/dist"))
  .use(createApp(db))
  .listen(Number(process.env.TEST_PORT || 3031), "127.0.0.1");
