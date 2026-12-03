import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { env } from "./config/env.js";

const app = createApp();
let server;

async function startServer() {
  await connectDb();
  console.log(`[server] Connected to MongoDB (${env.mongoUri})`);

  server = app.listen(env.port, () => {
    console.log(`[server] KaushalDrishti API listening on http://localhost:${env.port}`);
  });
}

const shutdown = async (signal) => {
  console.log(`[server] Received ${signal}, shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    console.log("[server] HTTP server closed.");
  }
  await disconnectDb();
  console.log("[server] MongoDB connection closed.");
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer().catch((err) => {
  console.error("[server] Failed to start:", err);
  process.exit(1);
});
