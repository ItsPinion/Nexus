import { timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { processDueJobs } from "./worker.js";

type WorkerRouteOptions = {
  secret?: string;
  processJobs?: (maxJobs: number) => Promise<number>;
  maxJobs?: number;
};

function matchesBearerToken(header: string | undefined, secret: string) {
  const match = /^Bearer\s+([^\s]+)$/i.exec(header ?? "");
  if (!match?.[1]) return false;

  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(secret);
  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
}

export function createWorkerRoutes(options: WorkerRouteOptions = {}) {
  const routes = new Hono();
  const processJobs = options.processJobs ?? processDueJobs;
  const maxJobs = options.maxJobs ?? 50;

  routes.post("/publishing", async (c) => {
    if (!options.secret || options.secret.length < 32) {
      return c.json({ error: "Publishing worker is not configured." }, 503);
    }

    if (!matchesBearerToken(c.req.header("authorization"), options.secret)) {
      return c.json({ error: "Unauthorized." }, 401);
    }

    try {
      const processed = await processJobs(maxJobs);
      return c.json({ data: { processed, maxJobs } });
    } catch (error) {
      console.error("Publishing worker request failed", {
        name: error instanceof Error ? error.name : "unknown",
      });
      return c.json({ error: "Publishing worker failed." }, 500);
    }
  });

  return routes;
}
