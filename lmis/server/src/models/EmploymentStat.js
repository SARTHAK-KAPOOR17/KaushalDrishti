import mongoose from "mongoose";

const employmentStatSchema = new mongoose.Schema(
  {
    district_code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    nco_code: {
      type: String,
      required: true,
      trim: true,
    },
    month: {
      type: String,
      required: true,
      trim: true,
    },
    employed: {
      type: Number,
      required: true,
      min: 0,
    },
    registered: {
      type: Number,
      required: true,
      min: 0,
    },
    source: {
      type: String,
      required: true,
      enum: ["e-Shram", "PLFS"],
    },
  },
  {
    timestamps: true,
  }
);

employmentStatSchema.index(
  { district_code: 1, nco_code: 1, month: 1, source: 1 },
  { unique: true }
);
employmentStatSchema.index({ nco_code: 1, district_code: 1, month: 1 });
employmentStatSchema.index({ month: 1, source: 1 });

export const EmploymentStat = mongoose.model("EmploymentStat", employmentStatSchema);
