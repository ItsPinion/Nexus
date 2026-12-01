import "dotenv/config";
import { serve } from "@hono/node-server";
import { Server } from "socket.io";
import { closeDatabase } from "@nexus/db";
import { apiEnv } from "./env.js";
import { app } from "./server.js";
import { socketAuthMiddleware } from "./auth/middleware.js";
import { registerChatSocketHandlers } from "./chat/socket.js";
import { createShutdownHandler } from "./lifecycle.js";

const httpServer = serve({ fetch: app.fetch, port: apiEnv.API_PORT }, (info) =>
  console.log(`Nexus API listening on http://localhost:${info.port}`),
);

const io = new Server(httpServer, {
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

const shutdown = createShutdownHandler({
  closeServer: () =>
    new Promise<void>((resolve) => {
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
