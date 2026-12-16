import Fee from "../models/Fee.js";
import Student from "../models/Student.js";
import Counter from "../models/Counter.js";
import httpError from "../utils/httpError.js";
import { getStudent } from "../utils/access.js";

const totals = (fees) => fees.reduce((t, f) => {
  if (f.status === "paid") t.paid += f.amount; else t.pending += f.amount;
  return t;
}, { paid: 0, pending: 0 });

export const listFees = async (req, res) => {
  const { status, studentId, classNo, section } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (studentId) filter.student = studentId;
  if (classNo) {
    const sf = { classNo: Number(classNo) };
    if (section) sf.section = String(section).toUpperCase();
    filter.student = { $in: (await Student.find(sf).select("_id")).map((s) => s._id) };
  }
  const items = await Fee.find(filter).sort({ status: -1, dueDate: 1 }).limit(500)
    .populate("student", "name userId classNo section");
  res.json({ success: true, items, totals: totals(items) });
};

// Ek student ko ya poori class (optionally section) ko fee assign
export const createFee = async (req, res) => {
  const { studentId, title, dueDate } = req.body;
  const amount = Number(req.body.amount);
  if (!title?.trim() || !(amount > 0) || !dueDate) throw httpError(400, "Title, amount and due date are required.");

  let students;
  if (studentId) {
    students = await Student.find({ _id: studentId });
  } else {
    const classNo = Number(req.body.classNo);
    if (!(classNo >= 1 && classNo <= 12)) throw httpError(400, "Select a student or a class.");
    const sf = { classNo, status: "active" };
    if (req.body.section) sf.section = String(req.body.section).toUpperCase();
    students = await Student.find(sf);
  }
  if (!students.length) throw httpError(404, "No students found for this selection.");

  await Fee.insertMany(students.map((s) => ({ student: s._id, title: title.trim(), amount, dueDate, remarks: req.body.remarks })));
  res.status(201).json({ success: true, message: `Fee assigned to ${students.length} student(s).` });
};

export const markPaid = async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw httpError(404, "Fee record not found.");
  if (fee.status === "paid") throw httpError(400, "Already marked as paid.");
  const mode = req.body.mode || "Cash";
  if (!["Cash", "UPI", "Card", "Bank Transfer", "Cheque"].includes(mode)) throw httpError(400, "Invalid payment mode.");

  const year = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate({ _id: `RCPT-${year}` }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  fee.status = "paid"; fee.paidOn = new Date(); fee.mode = mode;
  fee.receiptNo = `RCPT${year}-${String(counter.seq).padStart(4, "0")}`;
  if (req.body.remarks) fee.remarks = req.body.remarks;
  await fee.save();
  res.json({ success: true, item: fee });
};

export const deleteFee = async (req, res) => {
  const fee = await Fee.findByIdAndDelete(req.params.id);
  if (!fee) throw httpError(404, "Fee record not found.");
  res.json({ success: true, message: "Fee record deleted." });
};

export const myFees = async (req, res) => {
  const student = await getStudent(req);
  const items = await Fee.find({ student: student._id }).sort({ status: -1, dueDate: 1 });
  res.json({ success: true, items, totals: totals(items) });
};

// Receipt: admin ya usi student ko
export const getReceipt = async (req, res) => {
  const fee = await Fee.findById(req.params.id).populate("student", "name userId fatherName classNo section");
  if (!fee || fee.status !== "paid") throw httpError(404, "Receipt not available.");
  if (req.user.role === "student" && String(fee.student.userId) !== req.user.userId) throw httpError(403, "Not allowed.");
  if (req.user.role === "teacher") throw httpError(403, "Not allowed.");
  res.json({ success: true, item: fee });
};
