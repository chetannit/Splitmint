import mongoose from "mongoose";

const splitSchema = new mongoose.Schema(
  {
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
    },
    amount: { type: Number },
    percentage: { type: Number },
  },
  { _id: false },
);

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Participant",
      required: true,
    },
    amount: { type: Number, required: true },
    description: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    splitMode: {
      type: String,
      enum: ["equal", "custom", "percentage"],
      required: true,
    },
    splits: [splitSchema],
  },
  { timestamps: true },
);

export default mongoose.model("Expense", expenseSchema);
