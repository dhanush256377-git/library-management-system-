
const mongoose = require("mongoose");

const loanSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },

    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Member",
      required: true,
    },

    bookTitle: {
      type: String,
      required: true,
    },

    memberName: {
      type: String,
      required: true,
    },

    memberId: {
      type: String,
      required: true,
    },

    issueDate: {
      type: Date,
      required: true,
      default: Date.now,
    },

    returnDate: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["Issued", "Returned"],
      default: "Issued",
    },

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Fine amount
    fineAmount: {
      type: Number,
      default: 0,
    },

    // Fine payment status
    finePaid: {
      type: Boolean,
      default: false,
    },

    // Fine payment date
    finePaidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Loan", loanSchema);
