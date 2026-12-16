import mongoose from "mongoose";

const classRoomSchema = new mongoose.Schema({
  classNo: { type: Number, required: true, min: 1, max: 12 },
  section: { type: String, required: true, uppercase: true, trim: true, maxlength: 3 },
  classTeacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null }
}, { timestamps: true });

classRoomSchema.index({ classNo: 1, section: 1 }, { unique: true });
export default mongoose.model("ClassRoom", classRoomSchema);
