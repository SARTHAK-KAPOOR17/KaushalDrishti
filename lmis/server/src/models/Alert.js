import mongoose from "mongoose";

const alertSchema = new mongoose.Schema(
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
    type: {
      type: String,
      required: true,
      trim: true,
    },
    severity: {
      type: String,
      required: true,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
      default: "OPEN",
    },
  },
  {
    timestamps: true,
  }
);

alertSchema.index({ nsqf_trade: 1, district_code: 1, status: 1 });
alertSchema.index({ status: 1, severity: 1, createdAt: -1 });

export const Alert = mongoose.model("Alert", alertSchema);
