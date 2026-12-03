import mongoose from "mongoose";

const occupationSchema = new mongoose.Schema(
  {
    nco_code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    aliases: {
      type: [String],
      default: [],
    },
    nsqf_trade: {
      type: String,
      required: true,
      trim: true,
    },
    nsqf_level: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    sector: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

occupationSchema.index({ sector: 1, nsqf_trade: 1 });
occupationSchema.index({ nsqf_trade: 1 });
occupationSchema.index({ title: "text", aliases: "text", nsqf_trade: "text" });

export const Occupation = mongoose.model("Occupation", occupationSchema);
