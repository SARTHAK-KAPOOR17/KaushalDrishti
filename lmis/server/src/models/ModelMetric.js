import mongoose from "mongoose";

const modelMetricSchema = new mongoose.Schema(
  {
    nsqf_trade: {
      type: String,
      required: true,
      trim: true,
    },
    district_code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    mape: {
      type: Number,
      required: true,
      min: 0,
    },
    model: {
      type: String,
      required: true,
      trim: true,
    },
    trained_at: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

modelMetricSchema.index({ nsqf_trade: 1, district_code: 1, trained_at: -1 });
modelMetricSchema.index({ model: 1, trained_at: -1 });

export const ModelMetric = mongoose.model("ModelMetric", modelMetricSchema);
