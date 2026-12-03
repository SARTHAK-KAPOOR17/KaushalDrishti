import mongoose from "mongoose";

const postingSchema = new mongoose.Schema(
  {
    raw_title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    nco_code: {
      type: String,
      trim: true,
    },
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
    posted_date: {
      type: Date,
      required: true,
    },
    source: {
      type: String,
      required: true,
      trim: true,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
      default: 1.0,
    },
    // Optional deterministic key for idempotent batch seeding / external deduplication.
    external_id: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

postingSchema.index({ external_id: 1 }, { unique: true, sparse: true });
postingSchema.index({ nsqf_trade: 1, district_code: 1, posted_date: -1 });
postingSchema.index({ district_code: 1, posted_date: -1 });
postingSchema.index({ nco_code: 1, posted_date: -1 });
postingSchema.index({ source: 1, posted_date: -1 });

export const Posting = mongoose.model("Posting", postingSchema);
