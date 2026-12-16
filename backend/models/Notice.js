import mongoose from "mongoose";

const noticeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  audience: { type: String, enum: ["all", "student", "teacher"], default: "all" },
  classNo: { type: Number, default: null }, // null = saari classes
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdByName: String,
  createdByRole: String
}, { timestamps: true });

export default mongoose.model("Notice", noticeSchema);
