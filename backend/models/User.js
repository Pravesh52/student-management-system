import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "teacher", "student"], required: true },
  mustChangePassword: { type: Boolean, default: true },
  failedAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  passwordChangedAt: { type: Date, default: null }
}, { timestamps: true });

userSchema.virtual("isLocked").get(function () {
  return Boolean(this.lockUntil && this.lockUntil > Date.now());
});

export default mongoose.model("User", userSchema);
