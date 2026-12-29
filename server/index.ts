import pg from "pg";
import { connection } from "../db/connection.mjs";
import { createApp } from "./app";

const db = new pg.Pool(connection("sweety"));
createApp(db).listen(3000, "127.0.0.1");
