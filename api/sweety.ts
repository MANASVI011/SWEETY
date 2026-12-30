// Reuse the Express app and pool across requests in each warm Vercel instance.
export { app as default } from "../server/runtime.js";
