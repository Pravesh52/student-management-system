import mongoose from "mongoose";

const leaveSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  decidedByName: String,
  remark: { type: String, trim: true, maxlength: 300 }
}, { timestamps: true });

export default mongoose.model("Leave", leaveSchema);
