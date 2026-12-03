import { Router } from "express";
import { checkMlServiceHealth } from "../services/mlClient.js";

const router = Router();

/**
 * GET /health
 * Liveness probe for the Express API server.
 */
router.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "server" });
});

/**
 * GET /health/all
 * Aggregated health probe that verifies connectivity with the FastAPI ML service.
 */
router.get("/health/all", async (_req, res, next) => {
  try {
    const mlHealth = await checkMlServiceHealth();

    if (!mlHealth.ok) {
      return res.status(503).json({
        status: "degraded",
        service: "server",
        dependencies: {
          "ml-service": {
            status: "error",
            error: mlHealth.error,
          },
        },
      });
    }

    return res.status(200).json({
      status: "ok",
      service: "server",
      dependencies: {
        "ml-service": mlHealth.data,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
