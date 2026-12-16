import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  classNo: { type: Number, required: true, min: 1, max: 12 },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null }
}, { timestamps: true });

subjectSchema.index({ name: 1, classNo: 1 }, { unique: true });
export default mongoose.model("Subject", subjectSchema);
