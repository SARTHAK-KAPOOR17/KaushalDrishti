import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.routes.js";
import metaRoutes from "./routes/meta.routes.js";

/**
 * Creates and configures the Express application instance.
 * Separated from server startup to allow clean testing and modular middleware setup.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));

  // Health & metadata routes
  app.use("/", healthRoutes);
  app.use("/api/meta", metaRoutes);

  // Fallback 404 handler
  app.use((req, res) => {
    res.status(404).json({
      error: "Not Found",
      path: req.originalUrl,
    });
  });

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      error: err.message || "Internal Server Error",
    });
  });

  return app;
}
