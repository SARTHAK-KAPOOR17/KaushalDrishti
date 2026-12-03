import mongoose from "mongoose";

const forecastSchema = new mongoose.Schema(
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
    horizon: {
      type: Number,
      required: true,
      min: 1,
    },
    month: {
      type: String,
      required: true,
      trim: true,
    },
    yhat: {
      type: Number,
      required: true,
    },
    yhat_lower: {
      type: Number,
      required: true,
    },
    yhat_upper: {
      type: Number,
      required: true,
    },
    method: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

forecastSchema.index({ nsqf_trade: 1, district_code: 1, month: 1, horizon: 1 }, { unique: true });
forecastSchema.index({ nsqf_trade: 1, district_code: 1, month: 1 });

export const Forecast = mongoose.model("Forecast", forecastSchema);
