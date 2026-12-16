import Note from "../models/Note.js";
import httpError from "../utils/httpError.js";
import { assertSubjectTeacher, getStudent, getTeacher } from "../utils/access.js";
import { removeUploadedFile } from "../utils/helpers.js";

export const listNotes = async (req, res) => {
  const filter = {};
  if (req.user.role === "student") filter.classNo = (await getStudent(req)).classNo;
  else if (req.user.role === "teacher") filter.teacher = (await getTeacher(req))._id;
  if (req.query.subject) filter.subject = req.query.subject;
  if (req.query.classNo && req.user.role !== "student") filter.classNo = Number(req.query.classNo);
  const items = await Note.find(filter).sort({ createdAt: -1 }).populate("teacher", "name");
  res.json({ success: true, items });
};

export const createNote = async (req, res) => {
  const { title, description, subject, kind = "file", url } = req.body;
  const classNo = Number(req.body.classNo);
  const fileUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
  const fail = (m) => { removeUploadedFile(fileUrl); throw httpError(400, m); };

  if (!title?.trim() || !subject || !(classNo >= 1 && classNo <= 12)) fail("Title, subject and class are required.");
  if (!["file", "video", "link"].includes(kind)) fail("Invalid note type.");
  if (kind === "file" && !fileUrl) fail("Please attach a file.");
  if (kind !== "file" && !/^https?:\/\//i.test(url || "")) fail("A valid link (starting with http/https) is required.");

  try { await assertSubjectTeacher(req, classNo, subject); } catch (e) { removeUploadedFile(fileUrl); throw e; }
  const teacher = await getTeacher(req);
  const note = await Note.create({ title, description, subject, classNo, kind, url: kind === "file" ? undefined : url, fileUrl, teacher: teacher._id });
  res.status(201).json({ success: true, item: note });
};

export const deleteNote = async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw httpError(404, "Note not found.");
  if (req.user.role !== "admin" && String(note.teacher) !== String((await getTeacher(req))._id)) throw httpError(403, "Not your note.");
  removeUploadedFile(note.fileUrl);
  await note.deleteOne();
  res.json({ success: true, message: "Deleted." });
};
