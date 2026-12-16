import mongoose from "mongoose";

const homeworkSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000 },
  subject: { type: String, required: true, trim: true },
  classNo: { type: Number, required: true },
  section: { type: String, default: "", uppercase: true }, // "" = us class ke saare sections
  dueDate: { type: Date, required: true },
  maxMarks: { type: Number, default: 10 },
  attachmentUrl: { type: String },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true }
}, { timestamps: true });

export default mongoose.model("Homework", homeworkSchema);
