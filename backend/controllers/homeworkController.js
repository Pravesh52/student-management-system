import Homework from "../models/Homework.js";
import HomeworkSubmission from "../models/HomeworkSubmission.js";
import Student from "../models/Student.js";
import httpError from "../utils/httpError.js";
import { assertSubjectTeacher, getStudent, getTeacher } from "../utils/access.js";
import { removeUploadedFile } from "../utils/helpers.js";

const DAY = 24 * 60 * 60 * 1000;
const fileUrl = (req) => (req.file ? `/uploads/${req.file.filename}` : undefined);

export const listHomework = async (req, res) => {
  const { role } = req.user;
  let filter = {};
  if (role === "student") {
    const s = await getStudent(req);
    filter = { classNo: s.classNo, section: { $in: ["", s.section] } };
  } else if (role === "teacher") {
    filter = { teacher: (await getTeacher(req))._id };
  }
  if (req.query.subject) filter.subject = req.query.subject;
  const items = await Homework.find(filter).sort({ dueDate: -1 }).populate("teacher", "name");
  const ids = items.map((h) => h._id);

  if (role === "student") {
    const subs = await HomeworkSubmission.find({ homework: { $in: ids }, student: req.student._id });
    const map = new Map(subs.map((s) => [String(s.homework), s]));
    return res.json({ success: true, items: items.map((h) => ({ ...h.toJSON(), submission: map.get(String(h._id)) || null })) });
  }

  const subs = await HomeworkSubmission.find({ homework: { $in: ids } }).select("homework gradedAt");
  const tally = {};
  subs.forEach((s) => {
    const t = (tally[s.homework] ||= { submitted: 0, graded: 0 });
    t.submitted++; if (s.gradedAt) t.graded++;
  });
  res.json({ success: true, items: items.map((h) => ({ ...h.toJSON(), stats: tally[h._id] || { submitted: 0, graded: 0 } })) });
};

export const createHomework = async (req, res) => {
  const { title, description, subject, dueDate } = req.body;
  const classNo = Number(req.body.classNo);
  const section = String(req.body.section || "").toUpperCase();
  const maxMarks = req.body.maxMarks ? Number(req.body.maxMarks) : 10;
  if (!title?.trim() || !subject || !(classNo >= 1 && classNo <= 12) || !dueDate) {
    removeUploadedFile(fileUrl(req));
    throw httpError(400, "Title, subject, class and due date are required.");
  }
  try { await assertSubjectTeacher(req, classNo, subject); } catch (e) { removeUploadedFile(fileUrl(req)); throw e; }
  const teacher = await getTeacher(req).catch(() => null);
  if (!teacher) throw httpError(403, "Only teachers can assign homework.");
  const hw = await Homework.create({ title, description, subject, classNo, section, dueDate, maxMarks, attachmentUrl: fileUrl(req), teacher: teacher._id });
  res.status(201).json({ success: true, item: hw });
};

const ownHomework = async (req) => {
  const hw = await Homework.findById(req.params.id);
  if (!hw) throw httpError(404, "Homework not found.");
  if (req.user.role !== "admin" && String(hw.teacher) !== String((await getTeacher(req))._id)) {
    throw httpError(403, "This homework belongs to another teacher.");
  }
  return hw;
};

export const updateHomework = async (req, res) => {
  const hw = await ownHomework(req);
  ["title", "description", "dueDate", "maxMarks"].forEach((k) => { if (req.body[k] !== undefined) hw[k] = req.body[k]; });
  await hw.save();
  res.json({ success: true, item: hw });
};

export const deleteHomework = async (req, res) => {
  const hw = await ownHomework(req);
  const subs = await HomeworkSubmission.find({ homework: hw._id });
  subs.forEach((s) => removeUploadedFile(s.fileUrl));
  removeUploadedFile(hw.attachmentUrl);
  await HomeworkSubmission.deleteMany({ homework: hw._id });
  await hw.deleteOne();
  res.json({ success: true, message: "Homework deleted." });
};

// Teacher: kaun kaun submit kar chuka, kaun baaki
export const homeworkSubmissions = async (req, res) => {
  const hw = await ownHomework(req);
  const sf = { classNo: hw.classNo, status: "active" };
  if (hw.section) sf.section = hw.section;
  const [students, subs] = await Promise.all([
    Student.find(sf).sort({ section: 1, rollNo: 1, name: 1 }),
    HomeworkSubmission.find({ homework: hw._id })
  ]);
  const map = new Map(subs.map((s) => [String(s.student), s]));
  res.json({
    success: true, homework: hw,
    items: students.map((s) => ({
      student: { _id: s._id, name: s.name, userId: s.userId, section: s.section, rollNo: s.rollNo },
      submission: map.get(String(s._id)) || null
    }))
  });
};

export const submitHomework = async (req, res) => {
  const student = await getStudent(req);
  const hw = await Homework.findById(req.params.id);
  if (!hw || hw.classNo !== student.classNo || (hw.section && hw.section !== student.section)) {
    removeUploadedFile(fileUrl(req)); throw httpError(404, "Homework not found.");
  }
  const text = req.body.text?.trim();
  if (!text && !req.file) throw httpError(400, "Write an answer or attach a file.");

  const existing = await HomeworkSubmission.findOne({ homework: hw._id, student: student._id });
  if (existing?.gradedAt) { removeUploadedFile(fileUrl(req)); throw httpError(400, "Already graded. You can no longer change this submission."); }

  const late = Date.now() > new Date(hw.dueDate).getTime() + DAY;
  const sub = existing || new HomeworkSubmission({ homework: hw._id, student: student._id });
  sub.text = text; sub.late = late; sub.submittedAt = new Date();
  if (req.file) { removeUploadedFile(sub.fileUrl); sub.fileUrl = fileUrl(req); }
  await sub.save();
  res.status(201).json({ success: true, message: late ? "Submitted (late)." : "Submitted.", item: sub });
};

export const gradeSubmission = async (req, res) => {
  const sub = await HomeworkSubmission.findById(req.params.sid).populate("homework");
  if (!sub) throw httpError(404, "Submission not found.");
  if (req.user.role !== "admin" && String(sub.homework.teacher) !== String((await getTeacher(req))._id)) {
    throw httpError(403, "This homework belongs to another teacher.");
  }
  const marks = Number(req.body.marks);
  if (Number.isNaN(marks) || marks < 0 || marks > sub.homework.maxMarks) {
    throw httpError(400, `Marks must be between 0 and ${sub.homework.maxMarks}.`);
  }
  sub.marks = marks; sub.remarks = req.body.remarks?.trim(); sub.gradedAt = new Date();
  await sub.save();
  res.json({ success: true, item: sub });
};
