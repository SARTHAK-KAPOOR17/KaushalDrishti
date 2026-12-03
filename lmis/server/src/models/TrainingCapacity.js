import mongoose from "mongoose";

const trainingCapacitySchema = new mongoose.Schema(
  {
    district_code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    nsqf_trade: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: Number,
      required: true,
    },
    sanctioned_seats: {
      type: Number,
      required: true,
      min: 0,
    },
    enrolled: {
      type: Number,
      required: true,
      min: 0,
    },
    certified: {
      type: Number,
      required: true,
      min: 0,
    },
    placed: {
      type: Number,
      required: true,
      min: 0,
    },
    pass_rate: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    placement_rate: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
  },
  {
    timestamps: true,
  }
);

trainingCapacitySchema.index({ district_code: 1, nsqf_trade: 1, year: 1 }, { unique: true });
trainingCapacitySchema.index({ nsqf_trade: 1, district_code: 1, year: -1 });

export const TrainingCapacity = mongoose.model("TrainingCapacity", trainingCapacitySchema);
