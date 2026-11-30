import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

export const app = new Hono();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  }),
);

app.get("/health", (c) =>
  c.json({
    status: "ok",
    service: "nexus-api",
    timestamp: new Date().toISOString(),
  }),
);

app.notFound((c) => c.json({ error: "Not found" }, 404));
