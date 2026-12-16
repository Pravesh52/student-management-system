import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";
import Subject from "../models/Subject.js";
import ClassRoom from "../models/ClassRoom.js";
import httpError from "../utils/httpError.js";
import { clean, pick, removeUploadedFile } from "../utils/helpers.js";

// Student/Teacher apni profile khud complete kar sakte hain (photo, address, dob...)
const EDITABLE = {
  student: ["fatherName", "motherName", "gender", "dob", "address", "phone"],
  teacher: ["fatherName", "gender", "dob", "address", "phone", "qualification"]
};
const modelFor = (role) => ({ student: Student, teacher: Teacher }[role]);

export const getMyProfile = async (req, res) => {
  const { role } = req.user;
  if (role === "admin") return res.json({ success: true, role, profile: { name: req.user.name, userId: req.user.userId } });
  const profile = await modelFor(role).findOne({ user: req.user._id });
  if (!profile) throw httpError(404, "Profile not found.");
  const extra = {};
  if (role === "teacher") {
    extra.subjects = await Subject.find({ teacher: profile._id });
    extra.classTeacherOf = await ClassRoom.find({ classTeacher: profile._id });
  }
  res.json({ success: true, role, profile, ...extra });
};

export const updateMyProfile = async (req, res) => {
  const { role } = req.user;
  if (!EDITABLE[role]) throw httpError(403, "Not allowed.");
  const profile = await modelFor(role).findOne({ user: req.user._id });
  if (!profile) throw httpError(404, "Profile not found.");
  const data = pick(clean(req.body), EDITABLE[role]);
  if (data.dob === "") data.dob = null;
  Object.assign(profile, data);
  if (req.file) { removeUploadedFile(profile.photoUrl); profile.photoUrl = `/uploads/${req.file.filename}`; }
  await profile.save();
  res.json({ success: true, profile });
};
