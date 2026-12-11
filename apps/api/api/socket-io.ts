import { createServer } from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/postgres-adapter";
import pg from "pg";
import { apiEnv } from "../src/env.js";
import { socketAuthMiddleware } from "../src/auth/middleware.js";
import { registerChatSocketHandlers } from "../src/chat/socket.js";

export const config = { maxDuration: 300 };

const connectionString = apiEnv.DATABASE_URL_DIRECT ?? apiEnv.DATABASE_URL;

// The adapter uses PostgreSQL LISTEN/NOTIFY, which requires a direct Neon
// connection rather than the transaction-pooled DATABASE_URL.
const pool = new pg.Pool({
  connectionString,
  max: 2,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
  keepAlive: true,
});

pool.on("error", (error: Error) => {
  console.error("Socket adapter PostgreSQL pool error", {
    name: error.name,
  });
});

const httpServer = createServer();
const io = new Server(httpServer, {
  path: "/api/socket-io/socket.io",
  transports: ["websocket"],
  cors: {
    origin: apiEnv.WEB_ORIGIN,
    credentials: true,
    methods: ["GET", "POST"],
  },
});

io.adapter(createAdapter(pool, { channelPrefix: "nexus" }));
io.use(socketAuthMiddleware);
registerChatSocketHandlers(io);

io.on("connection", (socket) => {
  const user = socket.data.user as { id: string; email: string };
  console.log("Socket connected", { socketId: socket.id, userId: user.id });
  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected", {
      socketId: socket.id,
      userId: user.id,
      reason,
    });
  });
});

export default httpServer;
