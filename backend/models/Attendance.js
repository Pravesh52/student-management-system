import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  classNo: { type: Number, required: true },
  section: { type: String, required: true, uppercase: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  records: [{
    _id: false,
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    status: { type: String, enum: ["present", "absent", "leave"], required: true }
  }],
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

attendanceSchema.index({ classNo: 1, section: 1, date: 1 }, { unique: true });
export default mongoose.model("Attendance", attendanceSchema);
