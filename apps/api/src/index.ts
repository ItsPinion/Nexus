import "dotenv/config";
import { serve } from "@hono/node-server";
import { Server } from "socket.io";
import { app } from "./server.js";

const port = Number(process.env.API_PORT ?? 3000);

// Hono's Node adapter creates the HTTP server; Socket.IO attaches to that
// same server so REST routes and websocket upgrades share one port.
const httpServer = serve({ fetch: app.fetch, port }, (info) =>
  console.log(`Nexus API listening on http://localhost:${info.port}`),
);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  },
});

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  socket.on("disconnect", () =>
    console.log(`Socket disconnected: ${socket.id}`),
  );
});

export { io };
