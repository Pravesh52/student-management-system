import mongoose from "mongoose";

const REQUIRED_FOR_PROFILE = {
  name: "Name", fatherName: "Father's / Husband's name", dob: "Date of birth", address: "Address",
  phone: "Phone number", photoUrl: "Photo", designation: "Designation", joiningYear: "Joining year"
};

const teacherSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  userId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  fatherName: { type: String, trim: true, maxlength: 80 },
  gender: { type: String, enum: ["", "Male", "Female", "Other"], default: "" },
  dob: { type: Date },
  address: { type: String, trim: true, maxlength: 250 },
  phone: { type: String, trim: true, match: [/^\d{10}$/, "Phone number must be 10 digits."] },
  photoUrl: { type: String },
  designation: { type: String, trim: true, maxlength: 60 },   // e.g. PGT, TGT, PRT
  qualification: { type: String, trim: true, maxlength: 100 },
  mainSubject: { type: String, trim: true, maxlength: 60 },
  joiningYear: { type: Number, required: true, min: 1990, max: 2100 },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  profileComplete: { type: Boolean, default: false }
}, { timestamps: true, toJSON: { virtuals: true } });

teacherSchema.virtual("missingFields").get(function () {
  return Object.entries(REQUIRED_FOR_PROFILE).filter(([k]) => !this[k]).map(([, label]) => label);
});

teacherSchema.pre("save", function (next) {
  this.profileComplete = this.missingFields.length === 0;
  next();
});

export default mongoose.model("Teacher", teacherSchema);
