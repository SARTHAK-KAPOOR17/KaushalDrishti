import { Router } from "express";
import {
  Alert,
  DemandIndex,
  District,
  EmploymentStat,
  Forecast,
  Gap,
  ModelMetric,
  Occupation,
  Posting,
  TrainingCapacity,
} from "../models/index.js";

const router = Router();

/**
 * GET /api/meta/summary
 * Returns document counts for every collection in MongoDB.
 */
router.get("/summary", async (_req, res, next) => {
  try {
    const models = [
      ["occupations", Occupation],
      ["districts", District],
      ["postings", Posting],
      ["training_capacities", TrainingCapacity],
      ["employment_stats", EmploymentStat],
      ["demand_indices", DemandIndex],
      ["forecasts", Forecast],
      ["gaps", Gap],
      ["alerts", Alert],
      ["model_metrics", ModelMetric],
    ];

    const results = await Promise.all(
      models.map(async ([key, Model]) => [key, await Model.countDocuments()])
    );

    const collections = Object.fromEntries(results);
    const total = results.reduce((sum, [, count]) => sum + count, 0);

    res.status(200).json({
      status: "ok",
      collections,
      total,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
