import Attendance from "../models/Attendance.js";
import Student from "../models/Student.js";
import Leave from "../models/Leave.js";
import httpError from "../utils/httpError.js";
import { assertClassTeacher, getStudent } from "../utils/access.js";
import { escapeRegex, isDateStr, todayStr } from "../utils/helpers.js";

const summarize = (docs, studentId) => {
  let present = 0, absent = 0, leave = 0;
  const days = [];
  for (const d of docs) {
    const rec = d.records.find((r) => String(r.student) === String(studentId));
    if (!rec) continue;
    days.push({ date: d.date, status: rec.status });
    if (rec.status === "present") present++; else if (rec.status === "absent") absent++; else leave++;
  }
  const total = present + absent + leave;
  return { present, absent, leave, total, percent: total ? Math.round((present / total) * 100) : 0, days: days.sort((a, b) => b.date.localeCompare(a.date)) };
};

const parseClass = (q) => {
  const classNo = Number(q.classNo);
  const section = String(q.section || "").toUpperCase();
  if (!(classNo >= 1 && classNo <= 12) || !section) throw httpError(400, "Class and section are required.");
  return { classNo, section };
};

// Class teacher ke liye sheet: students + (agar already li hai to) pichli attendance
export const getSheet = async (req, res) => {
  const { classNo, section } = parseClass(req.query);
  const date = req.query.date || todayStr();
  if (!isDateStr(date)) throw httpError(400, "Date must be YYYY-MM-DD.");
  await assertClassTeacher(req, classNo, section);

  const students = await Student.find({ classNo, section, status: "active" }).sort({ rollNo: 1, name: 1 });
  const doc = await Attendance.findOne({ classNo, section, date });
  const saved = new Map((doc?.records || []).map((r) => [String(r.student), r.status]));

  // approved leave wale bacche default "leave" dikhenge
  const day = new Date(`${date}T00:00:00.000Z`);
  const onLeave = new Set((await Leave.find({
    student: { $in: students.map((s) => s._id) }, status: "approved", fromDate: { $lte: day }, toDate: { $gte: day }
  })).map((l) => String(l.student)));

  res.json({
    success: true, date, marked: Boolean(doc),
    items: students.map((s) => ({
      student: { _id: s._id, name: s.name, userId: s.userId, rollNo: s.rollNo },
      status: saved.get(String(s._id)) || (onLeave.has(String(s._id)) ? "leave" : "present")
    }))
  });
};

export const saveAttendance = async (req, res) => {
  const { classNo, section } = parseClass(req.body);
  const { date, records } = req.body;
  if (!isDateStr(date)) throw httpError(400, "Date must be YYYY-MM-DD.");
  if (date > todayStr()) throw httpError(400, "Attendance cannot be marked for a future date.");
  if (!Array.isArray(records) || !records.length) throw httpError(400, "Attendance records are required.");
  await assertClassTeacher(req, classNo, section);

  const valid = new Set((await Student.find({ classNo, section }).select("_id")).map((s) => String(s._id)));
  const clean = records.map((r) => {
    if (!valid.has(String(r.studentId))) throw httpError(400, "A student in the list does not belong to this class.");
    if (!["present", "absent", "leave"].includes(r.status)) throw httpError(400, "Invalid attendance status.");
    return { student: r.studentId, status: r.status };
  });

  const doc = await Attendance.findOneAndUpdate(
    { classNo, section, date },
    { classNo, section, date, records: clean, markedBy: req.user._id },
    { upsert: true, new: true }
  );
  res.json({ success: true, message: "Attendance saved.", item: doc });
};

// Student: apni attendance
export const myAttendance = async (req, res) => {
  const student = await getStudent(req);
  const docs = await Attendance.find({ classNo: student.classNo, section: student.section, "records.student": student._id }).sort({ date: -1 });
  const overall = summarize(docs, student._id);
  const month = req.query.month || todayStr().slice(0, 7);
  const monthDocs = docs.filter((d) => d.date.startsWith(month));
  const m = summarize(monthDocs, student._id);
  res.json({ success: true, overall: { ...overall, days: undefined }, month: { key: month, ...m } });
};

// Admin / Teacher: kisi ek student ki attendance
export const studentAttendance = async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw httpError(404, "Student not found.");
  const docs = await Attendance.find({ classNo: student.classNo, section: student.section, "records.student": student._id }).sort({ date: -1 });
  const s = summarize(docs, student._id);
  res.json({ success: true, summary: { ...s, days: undefined }, days: s.days.slice(0, 60) });
};

// Class ka monthly report
export const classReport = async (req, res) => {
  const { classNo, section } = parseClass(req.query);
  const month = req.query.month || todayStr().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month)) throw httpError(400, "Month must be YYYY-MM.");
  const [students, docs] = await Promise.all([
    Student.find({ classNo, section, status: "active" }).sort({ rollNo: 1, name: 1 }),
    Attendance.find({ classNo, section, date: new RegExp(`^${escapeRegex(month)}`) })
  ]);
  const items = students.map((s) => {
    const { present, absent, leave, total, percent } = summarize(docs, s._id);
    return { student: { _id: s._id, name: s.name, userId: s.userId, rollNo: s.rollNo }, present, absent, leave, total, percent };
  });
  res.json({ success: true, month, workingDays: docs.length, items });
};
