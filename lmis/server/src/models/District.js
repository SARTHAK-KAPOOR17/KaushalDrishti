import mongoose from "mongoose";

const districtSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      required: true,
      trim: true,
    },
    state_code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    district_code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    lat: {
      type: Number,
      required: true,
    },
    lng: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

districtSchema.index({ state_code: 1, name: 1 });
districtSchema.index({ state: 1 });

export const District = mongoose.model("District", districtSchema);
