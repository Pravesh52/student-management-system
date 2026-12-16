import Leave from "../models/Leave.js";
import Student from "../models/Student.js";
import ClassRoom from "../models/ClassRoom.js";
import httpError from "../utils/httpError.js";
import { getStudent, getTeacher } from "../utils/access.js";

export const applyLeave = async (req, res) => {
  const student = await getStudent(req);
  const { fromDate, toDate, reason } = req.body;
  if (!fromDate || !toDate || !reason?.trim()) throw httpError(400, "From date, to date and reason are required.");
  if (new Date(toDate) < new Date(fromDate)) throw httpError(400, "To date cannot be before from date.");
  const leave = await Leave.create({ student: student._id, fromDate, toDate, reason });
  res.status(201).json({ success: true, item: leave });
};

export const myLeaves = async (req, res) => {
  const student = await getStudent(req);
  res.json({ success: true, items: await Leave.find({ student: student._id }).sort({ createdAt: -1 }) });
};

// Teacher ko sirf apni class (class teacher) ke students ki leave dikhti hai; admin ko sab
const scopeFilter = async (req) => {
  if (req.user.role === "admin") return {};
  const teacher = await getTeacher(req);
  const rooms = await ClassRoom.find({ classTeacher: teacher._id });
  if (!rooms.length) return { _id: null };
  const students = await Student.find({ $or: rooms.map((r) => ({ classNo: r.classNo, section: r.section })) }).select("_id");
  return { student: { $in: students.map((s) => s._id) } };
};

export const listLeaves = async (req, res) => {
  const filter = await scopeFilter(req);
  if (req.query.status) filter.status = req.query.status;
  const items = await Leave.find(filter).sort({ createdAt: -1 }).limit(200).populate("student", "name userId classNo section");
  res.json({ success: true, items });
};

export const decideLeave = async (req, res) => {
  const { status, remark } = req.body;
  if (!["approved", "rejected"].includes(status)) throw httpError(400, "Status must be approved or rejected.");
  const allowed = await Leave.findOne({ $and: [{ _id: req.params.id }, await scopeFilter(req)] });
  if (!allowed) throw httpError(404, "Leave request not found for your class.");
  allowed.status = status; allowed.remark = remark?.trim();
  allowed.decidedBy = req.user._id; allowed.decidedByName = req.user.name;
  await allowed.save();
  res.json({ success: true, item: allowed });
};
