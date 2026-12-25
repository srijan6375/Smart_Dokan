import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { notFound, errorHandler } from "./middleware/error.middleware.js";

export function createApp(mounts) {
const app = express();
app.use(helmet());
const allowedOrigins = new Set([env.clientOrigin, process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null, process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : null].filter(Boolean));
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.has(origin)) return callback(null, true); return callback(new Error("Origin is not allowed by CORS.")); }, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));
for (const [path, router] of mounts) app.use(path, router);
app.use(notFound);
app.use(errorHandler);
return app;
}
