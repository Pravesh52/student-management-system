import Mark, { EXAMS } from "../models/Mark.js";
import Student from "../models/Student.js";
import httpError from "../utils/httpError.js";
import { assertSubjectTeacher, getStudent } from "../utils/access.js";
import { currentAcademicYear, gradeFor } from "../utils/helpers.js";

export const groupResults = (marks) => {
  const groups = new Map();
  for (const m of marks) {
    const key = `${m.academicYear}|${m.exam}`;
    if (!groups.has(key)) groups.set(key, { academicYear: m.academicYear, exam: m.exam, subjects: [], total: 0, max: 0 });
    const g = groups.get(key);
    g.subjects.push({ subject: m.subject, marks: m.marks, maxMarks: m.maxMarks });
    g.total += m.marks; g.max += m.maxMarks;
  }
  return [...groups.values()].map((g) => {
    const percent = g.max ? Math.round((g.total / g.max) * 1000) / 10 : 0;
    return { ...g, subjects: g.subjects.sort((a, b) => a.subject.localeCompare(b.subject)), percent, grade: gradeFor(percent) };
  }).sort((a, b) => b.academicYear.localeCompare(a.academicYear) || EXAMS.indexOf(b.exam) - EXAMS.indexOf(a.exam));
};

const parseSheetQuery = (q) => {
  const classNo = Number(q.classNo);
  const section = String(q.section || "").toUpperCase();
  if (!(classNo >= 1 && classNo <= 12) || !section || !q.subject || !EXAMS.includes(q.exam)) {
    throw httpError(400, "Class, section, subject and a valid exam are required.");
  }
  return { classNo, section, subject: q.subject, exam: q.exam, academicYear: q.academicYear || currentAcademicYear() };
};

export const getMarkSheet = async (req, res) => {
  const { classNo, section, subject, exam, academicYear } = parseSheetQuery(req.query);
  await assertSubjectTeacher(req, classNo, subject);
  const students = await Student.find({ classNo, section, status: "active" }).sort({ rollNo: 1, name: 1 });
  const marks = await Mark.find({ student: { $in: students.map((s) => s._id) }, subject, exam, academicYear });
  const map = new Map(marks.map((m) => [String(m.student), m]));
  res.json({
    success: true, academicYear, maxMarks: marks[0]?.maxMarks || null,
    items: students.map((s) => ({
      student: { _id: s._id, name: s.name, userId: s.userId, rollNo: s.rollNo },
      marks: map.get(String(s._id))?.marks ?? ""
    }))
  });
};

export const saveMarks = async (req, res) => {
  const { classNo, section, subject, exam, academicYear } = parseSheetQuery(req.body);
  const maxMarks = Number(req.body.maxMarks);
  if (!(maxMarks > 0)) throw httpError(400, "Maximum marks must be greater than 0.");
  if (!Array.isArray(req.body.entries)) throw httpError(400, "Marks entries are required.");
  await assertSubjectTeacher(req, classNo, subject);

  const valid = new Set((await Student.find({ classNo, section }).select("_id")).map((s) => String(s._id)));
  const ops = [];
  for (const e of req.body.entries) {
    if (e.marks === "" || e.marks === null || e.marks === undefined) continue;
    const marks = Number(e.marks);
    if (!valid.has(String(e.studentId))) throw httpError(400, "A student does not belong to this class.");
    if (Number.isNaN(marks) || marks < 0 || marks > maxMarks) throw httpError(400, `Marks must be between 0 and ${maxMarks}.`);
    ops.push({
      updateOne: {
        filter: { student: e.studentId, subject, exam, academicYear },
        update: { $set: { student: e.studentId, subject, exam, academicYear, classNo, maxMarks, marks, enteredBy: req.user._id } },
        upsert: true
      }
    });
  }
  if (!ops.length) throw httpError(400, "Enter marks for at least one student.");
  await Mark.bulkWrite(ops);
  res.json({ success: true, message: `Marks saved for ${ops.length} student(s).` });
};

export const myResults = async (req, res) => {
  const student = await getStudent(req);
  res.json({ success: true, items: groupResults(await Mark.find({ student: student._id })) });
};

export const studentResults = async (req, res) => {
  if (!(await Student.exists({ _id: req.params.id }))) throw httpError(404, "Student not found.");
  res.json({ success: true, items: groupResults(await Mark.find({ student: req.params.id })) });
};

export const examList = (_req, res) => res.json({ success: true, exams: EXAMS, academicYear: currentAcademicYear() });
