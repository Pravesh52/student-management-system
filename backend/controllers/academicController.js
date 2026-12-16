import ClassRoom from "../models/ClassRoom.js";
import Subject from "../models/Subject.js";
import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";
import httpError from "../utils/httpError.js";
import { getTeacher } from "../utils/access.js";

/* ---------- Classes / Sections ---------- */
export const listClassrooms = async (_req, res) => {
  const rooms = await ClassRoom.find().sort({ classNo: 1, section: 1 }).populate("classTeacher", "name userId");
  const counts = await Promise.all(rooms.map((r) => Student.countDocuments({ classNo: r.classNo, section: r.section })));
  res.json({ success: true, items: rooms.map((r, i) => ({ ...r.toJSON(), studentCount: counts[i] })) });
};

export const createClassroom = async (req, res) => {
  const classNo = Number(req.body.classNo);
  const section = String(req.body.section || "").trim().toUpperCase();
  if (!(classNo >= 1 && classNo <= 12) || !section) throw httpError(400, "Valid class (1-12) and section are required.");
  const room = await ClassRoom.create({ classNo, section });
  res.status(201).json({ success: true, item: room });
};

export const setClassTeacher = async (req, res) => {
  const { classTeacher } = req.body;
  if (classTeacher && !(await Teacher.exists({ _id: classTeacher }))) throw httpError(404, "Teacher not found.");
  const room = await ClassRoom.findByIdAndUpdate(req.params.id, { classTeacher: classTeacher || null }, { new: true });
  if (!room) throw httpError(404, "Class not found.");
  res.json({ success: true, item: room });
};

export const deleteClassroom = async (req, res) => {
  const room = await ClassRoom.findById(req.params.id);
  if (!room) throw httpError(404, "Class not found.");
  if (await Student.exists({ classNo: room.classNo, section: room.section })) {
    throw httpError(400, "This class still has students. Move them first.");
  }
  await room.deleteOne();
  res.json({ success: true, message: "Class deleted." });
};

// Teacher / admin: kisi class-section ke students
export const classStudents = async (req, res) => {
  const classNo = Number(req.params.classNo);
  const section = req.params.section.toUpperCase();
  const students = await Student.find({ classNo, section, status: "active" }).sort({ rollNo: 1, name: 1 });
  res.json({ success: true, items: students });
};

/* ---------- Subjects ---------- */
export const listSubjects = async (req, res) => {
  const filter = {};
  if (req.query.classNo) filter.classNo = Number(req.query.classNo);
  if (req.query.mine === "1" && req.user.role === "teacher") filter.teacher = (await getTeacher(req))._id;
  const items = await Subject.find(filter).sort({ classNo: 1, name: 1 }).populate("teacher", "name userId");
  res.json({ success: true, items });
};

export const createSubject = async (req, res) => {
  const name = String(req.body.name || "").trim();
  const classNo = Number(req.body.classNo);
  if (!name || !(classNo >= 1 && classNo <= 12)) throw httpError(400, "Subject name and class (1-12) are required.");
  const subject = await Subject.create({ name, classNo, teacher: req.body.teacher || null });
  res.status(201).json({ success: true, item: subject });
};

export const updateSubject = async (req, res) => {
  const update = {};
  if (req.body.teacher !== undefined) update.teacher = req.body.teacher || null;
  if (req.body.name) update.name = String(req.body.name).trim();
  const subject = await Subject.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!subject) throw httpError(404, "Subject not found.");
  res.json({ success: true, item: subject });
};

export const deleteSubject = async (req, res) => {
  const subject = await Subject.findByIdAndDelete(req.params.id);
  if (!subject) throw httpError(404, "Subject not found.");
  res.json({ success: true, message: "Subject deleted." });
};

// Teacher ki apni classes: class teacher + subjects
export const myTeachingLoad = async (req, res) => {
  const teacher = await getTeacher(req);
  const [classTeacherOf, subjects] = await Promise.all([
    ClassRoom.find({ classTeacher: teacher._id }).sort({ classNo: 1, section: 1 }),
    Subject.find({ teacher: teacher._id }).sort({ classNo: 1, name: 1 })
  ]);
  res.json({ success: true, classTeacherOf, subjects });
};
