import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";
import ClassRoom from "../models/ClassRoom.js";
import Subject from "../models/Subject.js";
import Fee from "../models/Fee.js";
import Leave from "../models/Leave.js";
import Attendance from "../models/Attendance.js";
import Homework from "../models/Homework.js";
import HomeworkSubmission from "../models/HomeworkSubmission.js";
import Notice from "../models/Notice.js";
import Mark from "../models/Mark.js";
import { getStudent, getTeacher } from "../utils/access.js";
import { noticeFilterFor } from "./noticeController.js";
import { groupResults } from "./markController.js";
import { todayStr } from "../utils/helpers.js";

const sum = (arr, key = "amount") => arr.reduce((t, x) => t + x[key], 0);
// Is mahine kitna paisa mila (partial payments ko milakar)
const collectedSince = (fees, since) => fees.reduce((t, f) => t + (f.history || []).filter((p) => p.paidOn >= since).reduce((a, p) => a + p.amount, 0), 0);

export const adminDashboard = async (req, res) => {
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const [students, teachers, classrooms, subjects, pendingLeaves, pendingFees, paidFees, todayDocs, recentStudents, notices, allStudents] = await Promise.all([
    Student.countDocuments({ status: "active" }), Teacher.countDocuments({ status: "active" }),
    ClassRoom.countDocuments(), Subject.countDocuments(), Leave.countDocuments({ status: "pending" }),
    Fee.find({ status: { $ne: "paid" } }), Fee.find({ paidOn: { $gte: monthStart } }),
    Attendance.find({ date: todayStr() }), Student.find().sort({ createdAt: -1 }).limit(5),
    Notice.find().sort({ createdAt: -1 }).limit(4), Student.find({ status: "active" }).select("classNo")
  ]);
  let present = 0, total = 0;
  todayDocs.forEach((d) => d.records.forEach((r) => { total++; if (r.status === "present") present++; }));
  const perClass = {};
  allStudents.forEach((s) => { perClass[s.classNo] = (perClass[s.classNo] || 0) + 1; });
  res.json({
    success: true,
    stats: {
      students, teachers, classrooms, subjects, pendingLeaves,
      pendingFeeAmount: sum(pendingFees, "remaining"), pendingFeeCount: pendingFees.length, collectedThisMonth: collectedSince(paidFees, monthStart),
      todayAttendance: { marked: todayDocs.length, present, total, percent: total ? Math.round((present / total) * 100) : null }
    },
    perClass: Array.from({ length: 12 }, (_, i) => ({ classNo: i + 1, count: perClass[i + 1] || 0 })),
    recentStudents, notices
  });
};

export const teacherDashboard = async (req, res) => {
  const teacher = await getTeacher(req);
  const [classTeacherOf, subjects, homework, notices] = await Promise.all([
    ClassRoom.find({ classTeacher: teacher._id }).sort({ classNo: 1, section: 1 }),
    Subject.find({ teacher: teacher._id }).sort({ classNo: 1, name: 1 }),
    Homework.find({ teacher: teacher._id }).select("_id"),
    Notice.find(await noticeFilterFor(req)).sort({ createdAt: -1 }).limit(4)
  ]);
  const toGrade = await HomeworkSubmission.countDocuments({ homework: { $in: homework.map((h) => h._id) }, gradedAt: null });

  const students = classTeacherOf.length
    ? await Student.find({ $or: classTeacherOf.map((r) => ({ classNo: r.classNo, section: r.section })) }).select("_id")
    : [];
  const pendingLeaves = students.length ? await Leave.countDocuments({ status: "pending", student: { $in: students.map((s) => s._id) } }) : 0;

  const today = todayStr();
  const marked = await Attendance.find({ date: today, $or: classTeacherOf.length ? classTeacherOf.map((r) => ({ classNo: r.classNo, section: r.section })) : [{ _id: null }] });
  const markedSet = new Set(marked.map((m) => `${m.classNo}-${m.section}`));

  res.json({
    success: true, profileComplete: teacher.profileComplete, missingFields: teacher.missingFields,
    stats: { subjects: subjects.length, classTeacherOf: classTeacherOf.length, homework: homework.length, toGrade, pendingLeaves },
    classTeacherOf: classTeacherOf.map((r) => ({ ...r.toJSON(), attendanceMarkedToday: markedSet.has(`${r.classNo}-${r.section}`) })),
    subjects, notices
  });
};

export const studentDashboard = async (req, res) => {
  const student = await getStudent(req);
  const [attDocs, hw, fees, marks, leaves, notices] = await Promise.all([
    Attendance.find({ classNo: student.classNo, section: student.section, "records.student": student._id }),
    Homework.find({ classNo: student.classNo, section: { $in: ["", student.section] } }).sort({ dueDate: 1 }),
    Fee.find({ student: student._id, status: { $ne: "paid" } }).sort({ dueDate: 1 }),
    Mark.find({ student: student._id }),
    Leave.countDocuments({ student: student._id, status: "pending" }),
    Notice.find(await noticeFilterFor(req)).sort({ createdAt: -1 }).limit(4)
  ]);

  let present = 0, total = 0;
  attDocs.forEach((d) => { const r = d.records.find((x) => String(x.student) === String(student._id)); if (r) { total++; if (r.status === "present") present++; } });

  const subs = await HomeworkSubmission.find({ homework: { $in: hw.map((h) => h._id) }, student: student._id }).select("homework");
  const done = new Set(subs.map((s) => String(s.homework)));
  const pendingHw = hw.filter((h) => !done.has(String(h._id)));
  const results = groupResults(marks);

  res.json({
    success: true, student,
    stats: {
      attendancePercent: total ? Math.round((present / total) * 100) : null, attendanceDays: total,
      pendingHomework: pendingHw.length, feeDue: sum(fees, "remaining"), feeDueCount: fees.length, pendingLeaves: leaves
    },
    upcomingHomework: pendingHw.slice(0, 5), nextFee: fees[0] || null,
    latestResult: results[0] ? { exam: results[0].exam, academicYear: results[0].academicYear, percent: results[0].percent, grade: results[0].grade } : null,
    notices
  });
};
