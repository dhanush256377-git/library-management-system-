const mongoose = require("mongoose");

const fineSettingsSchema = new mongoose.Schema(
  {
    loanPeriodDays: {
      type: Number,
      default: 14,
      min: 1,
    },
    finePerDay: {
      type: Number,
      default: 5,
      min: 0,
    },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FineSettings", fineSettingsSchema);