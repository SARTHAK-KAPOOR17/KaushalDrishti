import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`[server] KaushalDrishti API listening on http://localhost:${env.port}`);
});

const shutdown = (signal) => {
  console.log(`[server] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    console.log("[server] HTTP server closed.");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
