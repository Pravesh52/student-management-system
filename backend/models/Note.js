import mongoose from "mongoose";

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000 },
  subject: { type: String, required: true, trim: true },
  classNo: { type: Number, required: true },
  kind: { type: String, enum: ["file", "video", "link"], default: "file" },
  url: { type: String, trim: true },     // video / external link
  fileUrl: { type: String },             // uploaded PDF/notes
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true }
}, { timestamps: true });

export default mongoose.model("Note", noteSchema);
