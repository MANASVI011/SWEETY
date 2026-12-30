import express from "express";
import { app } from "./runtime.js";

const server = express();
if (process.env.SERVE_CLIENT === "true")
  server.use(express.static("client/dist"));
server.use(app);
server.listen(
  Number(process.env.PORT || 3000),
  process.env.LISTEN_HOST || "127.0.0.1",
);
