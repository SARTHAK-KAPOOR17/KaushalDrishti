import mongoose from "mongoose";

const gapSchema = new mongoose.Schema(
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
    forecast_demand: {
      type: Number,
      required: true,
    },
    effective_supply: {
      type: Number,
      required: true,
    },
    gap: {
      type: Number,
      required: true,
    },
    severity: {
      type: Number,
      required: true,
    },
    flag: {
      type: String,
      required: true,
      enum: ["ACUTE_SHORTAGE", "APPROACHING_SATURATION", "OVERSUPPLY", "NORMAL"],
      default: "NORMAL",
    },
    rank: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

gapSchema.index({ nsqf_trade: 1, district_code: 1 }, { unique: true });
gapSchema.index({ flag: 1, rank: 1 });
gapSchema.index({ district_code: 1, severity: -1 });
gapSchema.index({ rank: 1 });

export const Gap = mongoose.model("Gap", gapSchema);
