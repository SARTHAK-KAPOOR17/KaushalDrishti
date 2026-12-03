import mongoose from "mongoose";

const demandIndexSchema = new mongoose.Schema(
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
    month: {
      type: String,
      required: true,
      trim: true,
    },
    signals: {
      postings: { type: Number, default: 0 },
      hiring: { type: Number, default: 0 },
      employment: { type: Number, default: 0 },
      vacancies: { type: Number, default: 0 },
    },
    di_score: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

demandIndexSchema.index({ nsqf_trade: 1, district_code: 1, month: 1 }, { unique: true });
demandIndexSchema.index({ district_code: 1, month: 1, di_score: -1 });

export const DemandIndex = mongoose.model("DemandIndex", demandIndexSchema);
