import mongoose from "mongoose";

export const EXAMS = ["Unit Test 1", "Unit Test 2", "Half Yearly", "Annual"];

const markSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  classNo: { type: Number, required: true },
  subject: { type: String, required: true, trim: true },
  exam: { type: String, enum: EXAMS, required: true },
  academicYear: { type: String, required: true },
  maxMarks: { type: Number, required: true, min: 1 },
  marks: { type: Number, required: true, min: 0 },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

markSchema.index({ student: 1, subject: 1, exam: 1, academicYear: 1 }, { unique: true });
export default mongoose.model("Mark", markSchema);
