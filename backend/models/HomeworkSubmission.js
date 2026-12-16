import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema({
  homework: { type: mongoose.Schema.Types.ObjectId, ref: "Homework", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  text: { type: String, trim: true, maxlength: 3000 },
  fileUrl: { type: String },
  submittedAt: { type: Date, default: Date.now },
  late: { type: Boolean, default: false },
  marks: { type: Number, default: null },
  remarks: { type: String, trim: true, maxlength: 500 },
  gradedAt: { type: Date, default: null }
}, { timestamps: true });

submissionSchema.index({ homework: 1, student: 1 }, { unique: true });
export default mongoose.model("HomeworkSubmission", submissionSchema);
