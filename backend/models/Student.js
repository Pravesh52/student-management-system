import mongoose from "mongoose";

const REQUIRED_FOR_PROFILE = {
  name: "Name", fatherName: "Father's name", dob: "Date of birth", address: "Address",
  phone: "Phone number", photoUrl: "Photo", classNo: "Class", section: "Section", admissionYear: "Admission year"
};

const studentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  userId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  fatherName: { type: String, trim: true, maxlength: 80 },
  motherName: { type: String, trim: true, maxlength: 80 },
  gender: { type: String, enum: ["", "Male", "Female", "Other"], default: "" },
  dob: { type: Date },
  address: { type: String, trim: true, maxlength: 250 },
  phone: { type: String, trim: true, match: [/^\d{10}$/, "Phone number must be 10 digits."] },
  photoUrl: { type: String },
  classNo: { type: Number, required: true, min: 1, max: 12 },
  section: { type: String, required: true, uppercase: true, trim: true, maxlength: 3 },
  stream: { type: String, enum: ["", "Science", "Commerce", "Arts"], default: "" },
  admissionYear: { type: Number, required: true, min: 2000, max: 2100 },
  rollNo: { type: String, trim: true },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  profileComplete: { type: Boolean, default: false }
}, { timestamps: true, toJSON: { virtuals: true } });

studentSchema.virtual("missingFields").get(function () {
  return Object.entries(REQUIRED_FOR_PROFILE).filter(([k]) => !this[k]).map(([, label]) => label);
});

// ID card tabhi jab profile 100% complete ho
studentSchema.pre("save", function (next) {
  this.profileComplete = this.missingFields.length === 0;
  next();
});

export default mongoose.model("Student", studentSchema);
