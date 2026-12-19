import User from "../models/User.js";
import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";
import ClassRoom from "../models/ClassRoom.js";
import Subject from "../models/Subject.js";
import Homework from "../models/Homework.js";
import HomeworkSubmission from "../models/HomeworkSubmission.js";
import Mark from "../models/Mark.js";
import Fee from "../models/Fee.js";
import Leave from "../models/Leave.js";
import bcrypt from "bcryptjs";
import httpError from "../utils/httpError.js";
import generateTempPassword from "../utils/generatePassword.js";
import { createUserAccount } from "../utils/createUserAccount.js";
import { ensureClassRoom } from "../utils/access.js";
import { clean, currentAcademicYear, escapeRegex, pick, removeUploadedFile } from "../utils/helpers.js";

// Student aur Teacher ka admin-side CRUD ek hi factory se (same logic, alag fields)
const CONFIG = {
  student: {
    Model: Student, role: "student", yearField: "admissionYear",
    fields: ["name", "fatherName", "motherName", "gender", "dob", "address", "phone", "classNo", "section", "stream", "admissionYear", "rollNo"],
    numeric: ["classNo", "admissionYear"],
    required: ["name", "classNo", "section"],
    afterSave: (doc) => ensureClassRoom(doc.classNo, doc.section),
    cascade: async (doc) => {
      await Promise.all([
        HomeworkSubmission.deleteMany({ student: doc._id }), Mark.deleteMany({ student: doc._id }),
        Fee.deleteMany({ student: doc._id }), Leave.deleteMany({ student: doc._id })
      ]);
    }
  },
  teacher: {
    Model: Teacher, role: "teacher", yearField: "joiningYear",
    fields: ["name", "fatherName", "gender", "dob", "address", "phone", "designation", "qualification", "mainSubject", "joiningYear"],
    numeric: ["joiningYear"],
    required: ["name"],
    afterSave: async () => {},
    cascade: async (doc) => {
      await ClassRoom.updateMany({ classTeacher: doc._id }, { classTeacher: null });
      await Subject.updateMany({ teacher: doc._id }, { teacher: null });
    }
  }
};

const normalize = (body, cfg) => {
  const data = pick(clean(body), cfg.fields);
  cfg.numeric.forEach((k) => { if (data[k] !== undefined) data[k] = data[k] === "" ? undefined : Number(data[k]); });
  if (data.dob === "") data.dob = null;
  if (data.section) data.section = String(data.section).toUpperCase();
  return data;
};

// Admission ke waqt: Admission fee + Total fee ke records banao (optional)
const createAdmissionFees = async (studentId, body) => {
  const admissionFee = Number(body.admissionFee) || 0;
  const totalFee = Number(body.totalFee) || 0;
  if (admissionFee < 0 || totalFee < 0) throw httpError(400, "Fee amounts cannot be negative.");
  const records = [];
  const today = new Date();
  const dueDate = body.feeDueDate ? new Date(body.feeDueDate) : new Date(today.getTime() + 30 * 864e5);
  if (admissionFee > 0) records.push({ student: studentId, title: "Admission fee", amount: admissionFee, dueDate: today });
  if (totalFee > 0) records.push({ student: studentId, title: `Total fee (${currentAcademicYear()})`, amount: totalFee, dueDate });
  if (records.length) await Fee.insertMany(records);
  return records.length;
};

const credentialsOf = (user, tempPassword) => ({ userId: user.userId, name: user.name, role: user.role, tempPassword });

export const makePeopleController = (type) => {
  const cfg = CONFIG[type];
  const { Model } = cfg;
  const label = type === "student" ? "Student" : "Teacher";

  const list = async (req, res) => {
    const { q, status, classNo, section, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (q) { const rx = new RegExp(escapeRegex(q), "i"); filter.$or = [{ name: rx }, { userId: rx }]; }
    if (status) filter.status = status;
    if (type === "student") {
      if (classNo) filter.classNo = Number(classNo);
      if (section) filter.section = String(section).toUpperCase();
    }
    const p = Math.max(1, Number(page)); const l = Math.min(200, Math.max(1, Number(limit)));
    const sort = type === "student" ? { classNo: 1, section: 1, name: 1 } : { name: 1 };
    const [items, total] = await Promise.all([
      Model.find(filter).sort(sort).skip((p - 1) * l).limit(l),
      Model.countDocuments(filter)
    ]);
    res.json({ success: true, items, total, page: p, pages: Math.ceil(total / l) || 1 });
  };

  const get = async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw httpError(404, `${label} not found.`);
    const extra = {};
    if (type === "teacher") {
      extra.subjects = await Subject.find({ teacher: doc._id }).sort({ classNo: 1, name: 1 });
      extra.classTeacherOf = await ClassRoom.find({ classTeacher: doc._id });
    }
    res.json({ success: true, item: doc, ...extra });
  };

  const create = async (req, res) => {
    const data = normalize(req.body, cfg);
    for (const k of cfg.required) {
      if (!data[k]) { removeUploadedFile(req.file && `/uploads/${req.file.filename}`); throw httpError(400, `${k} is required.`); }
    }
    if (type === "student" && (data.classNo < 1 || data.classNo > 12)) throw httpError(400, "Class must be between 1 and 12.");
    const year = data[cfg.yearField] || new Date().getFullYear();
    data[cfg.yearField] = year;

    if (type === "student" && (Number(req.body.admissionFee) < 0 || Number(req.body.totalFee) < 0)) {
      removeUploadedFile(req.file && `/uploads/${req.file.filename}`);
      throw httpError(400, "Fee amounts cannot be negative.");
    }

    const { user, tempPassword } = await createUserAccount({ name: data.name, role: cfg.role, year });
    try {
      const doc = new Model({ ...data, user: user._id, userId: user.userId, photoUrl: req.file ? `/uploads/${req.file.filename}` : undefined });
      await doc.save();
      await cfg.afterSave(doc);
      const feesCreated = type === "student" ? await createAdmissionFees(doc._id, req.body) : 0;
      res.status(201).json({ success: true, item: doc, feesCreated, credentials: credentialsOf(user, tempPassword) });
    } catch (err) {
      await User.deleteOne({ _id: user._id });
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      throw err;
    }
  };

  const update = async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw httpError(404, `${label} not found.`);
    const data = normalize(req.body, cfg);
    if (data.name === "") throw httpError(400, "Name cannot be empty.");
    Object.assign(doc, data);
    if (req.file) { removeUploadedFile(doc.photoUrl); doc.photoUrl = `/uploads/${req.file.filename}`; }
    await doc.save();
    if (data.name) await User.updateOne({ _id: doc.user }, { name: doc.name });
    await cfg.afterSave(doc);
    res.json({ success: true, item: doc });
  };

  const setStatus = async (req, res) => {
    const { status } = req.body;
    if (!["active", "inactive"].includes(status)) throw httpError(400, "Invalid status.");
    const doc = await Model.findById(req.params.id);
    if (!doc) throw httpError(404, `${label} not found.`);
    doc.status = status;
    await doc.save();
    await User.updateOne({ _id: doc.user }, { isActive: status === "active" }); // inactive hone par login band
    res.json({ success: true, item: doc });
  };

  // Admin naya temp password banata hai (forgot password ka flow)
  const resetPassword = async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw httpError(404, `${label} not found.`);
    const user = await User.findById(doc.user);
    const tempPassword = generateTempPassword();
    user.passwordHash = await bcrypt.hash(tempPassword, 12);
    user.mustChangePassword = true;
    user.passwordChangedAt = new Date();   // purane login tokens invalid
    user.failedAttempts = 0;
    user.lockUntil = null;
    await user.save();
    res.json({ success: true, message: "Password reset.", credentials: credentialsOf(user, tempPassword) });
  };

  const remove = async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw httpError(404, `${label} not found.`);
    await cfg.cascade(doc);
    removeUploadedFile(doc.photoUrl);
    await User.deleteOne({ _id: doc.user });
    await doc.deleteOne();
    res.json({ success: true, message: `${label} deleted.` });
  };

  return { list, get, create, update, setStatus, resetPassword, remove };
};
