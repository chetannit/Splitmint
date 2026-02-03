import mongoose from "mongoose";

const participantSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true },
    color: { type: String, trim: true },
    avatar: { type: String, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Participant", participantSchema);
