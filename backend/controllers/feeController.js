import Fee, { PAYMENT_MODES } from "../models/Fee.js";
import Student from "../models/Student.js";
import Counter from "../models/Counter.js";
import httpError from "../utils/httpError.js";
import { getStudent } from "../utils/access.js";

// paid = ab tak mila, pending = jitna abhi baaki hai
const rs = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const totals = (fees) => fees.reduce((t, f) => ({ paid: t.paid + f.paid, pending: t.pending + f.remaining }), { paid: 0, pending: 0 });

export const listFees = async (req, res) => {
  const { status, studentId, classNo, section } = req.query;
  const filter = {};
  if (status === "pending") filter.status = { $ne: "paid" };   // unpaid + partial dono
  else if (status) filter.status = status;
  if (studentId) filter.student = studentId;
  if (classNo) {
    const sf = { classNo: Number(classNo) };
    if (section) sf.section = String(section).toUpperCase();
    filter.student = { $in: (await Student.find(sf).select("_id")).map((s) => s._id) };
  }
  const items = await Fee.find(filter).sort({ dueDate: 1 }).limit(500).populate("student", "name userId classNo section");
  res.json({ success: true, items, totals: totals(items) });
};

// Ek student ko ya poori class (optionally section) ko target fee assign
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

// Payment record: poori ya partial. Baaki amount khud pending me rehta hai.
export const markPaid = async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw httpError(404, "Fee record not found.");
  if (fee.remaining <= 0) throw httpError(400, "This fee is already fully paid.");

  const amount = req.body.amount === undefined || req.body.amount === "" ? fee.remaining : Number(req.body.amount);
  if (!(amount > 0)) throw httpError(400, "Enter an amount greater than 0.");
  if (amount > fee.remaining) throw httpError(400, `Amount is more than the remaining balance (${rs(fee.remaining)}).`);
  const mode = req.body.mode || "Cash";
  if (!PAYMENT_MODES.includes(mode)) throw httpError(400, "Invalid payment mode.");

  const year = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate({ _id: `RCPT-${year}` }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  const receiptNo = `RCPT${year}-${String(counter.seq).padStart(4, "0")}`;

  const alreadyPaid = fee.paid; // purane records ke liye bhi sahi base
  fee.payments.push({ amount, mode, paidOn: new Date(), receiptNo, remarks: req.body.remarks?.trim() });
  fee.paidAmount = alreadyPaid + amount;
  fee.status = fee.paidAmount >= fee.amount ? "paid" : "partial";
  fee.paidOn = new Date(); fee.mode = mode; fee.receiptNo = receiptNo;
  await fee.save();

  res.json({ success: true, item: fee, message: fee.remaining > 0 ? `${rs(amount)} received. ${rs(fee.remaining)} is still pending.` : "Fee fully paid." });
};

export const deleteFee = async (req, res) => {
  const fee = await Fee.findByIdAndDelete(req.params.id);
  if (!fee) throw httpError(404, "Fee record not found.");
  res.json({ success: true, message: "Fee record deleted." });
};

export const myFees = async (req, res) => {
  const student = await getStudent(req);
  const items = await Fee.find({ student: student._id }).sort({ dueDate: 1 });
  res.json({ success: true, items, totals: totals(items) });
};

// Receipt: har payment ka alag (?payment=<id>), default last payment
export const getReceipt = async (req, res) => {
  const fee = await Fee.findById(req.params.id).populate("student", "name userId fatherName classNo section");
  if (!fee || !fee.history.length) throw httpError(404, "Receipt not available.");
  if (req.user.role === "student" && fee.student.userId !== req.user.userId) throw httpError(403, "Not allowed.");

  const history = fee.history;
  const idx = req.query.payment ? history.findIndex((p) => String(p._id) === req.query.payment) : history.length - 1;
  if (idx < 0) throw httpError(404, "Payment not found.");
  const paidSoFar = history.slice(0, idx + 1).reduce((t, p) => t + p.amount, 0);
  const p = history[idx];
  res.json({
    success: true, item: fee,
    payment: { _id: p._id, amount: p.amount, mode: p.mode, paidOn: p.paidOn, receiptNo: p.receiptNo, paidSoFar, balanceAfter: Math.max(0, fee.amount - paidSoFar) }
  });
};
