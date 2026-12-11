import "dotenv/config";
import { serve } from "@hono/node-server";
import { Server } from "socket.io";
import { closeDatabase } from "@nexus/db";
import { apiEnv } from "./env.js";
import { app } from "./server.js";
import { socketAuthMiddleware } from "./auth/middleware.js";
import { registerChatSocketHandlers } from "./chat/socket.js";
import { createShutdownHandler } from "./lifecycle.js";
import { processDueJobs } from "./publishing/worker.js";

const httpServer = serve({ fetch: app.fetch, port: apiEnv.API_PORT }, (info) =>
  console.log(`Nexus API listening on http://localhost:${info.port}`),
);

const io = new Server(httpServer, {
  path: "/api/socket-io/socket.io",
  cors: {
    origin: apiEnv.WEB_ORIGIN,
    credentials: true,
    methods: ["GET", "POST"],
  },
});

io.use(socketAuthMiddleware);
registerChatSocketHandlers(io);

io.on("connection", (socket) => {
  const user = socket.data.user as { id: string; email: string };
  console.log(`Socket connected: ${socket.id} (user ${user.id})`);
  socket.on("disconnect", () =>
    console.log(`Socket disconnected: ${socket.id}`),
  );
});

let workerBusy = false;
const workerTimer =
  process.env.PUBLISHING_WORKER_ENABLED === "false"
    ? undefined
    : setInterval(() => {
        if (workerBusy) return;
        workerBusy = true;
        void processDueJobs(10)
          .catch((error: unknown) =>
            console.error("Publishing worker tick failed", {
              name: error instanceof Error ? error.name : "unknown",
            }),
          )
          .finally(() => {
            workerBusy = false;
          });
      }, 10_000);
workerTimer?.unref();
const shutdown = createShutdownHandler({
  closeServer: () =>
    new Promise<void>((resolve) => {
      if (workerTimer) clearInterval(workerTimer);
      io.close(() => resolve());
    }),
  closeDatabase,
});

process.once("SIGINT", () => {
  void shutdown("SIGINT").catch((error: unknown) => {
    console.error("Graceful shutdown failed", error);
    process.exitCode = 1;
  });
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM").catch((error: unknown) => {
    console.error("Graceful shutdown failed", error);
    process.exitCode = 1;
  });
});

export { io };
