import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";
import ClassRoom from "../models/ClassRoom.js";
import Subject from "../models/Subject.js";
import httpError from "./httpError.js";

export const getTeacher = async (req) => {
  if (!req.teacher) req.teacher = await Teacher.findOne({ user: req.user._id });
  if (!req.teacher) throw httpError(404, "Teacher profile not found.");
  return req.teacher;
};

export const getStudent = async (req) => {
  if (!req.student) req.student = await Student.findOne({ user: req.user._id });
  if (!req.student) throw httpError(404, "Student profile not found.");
  return req.student;
};

// Attendance sirf class teacher (ya admin) le sakta hai
export const assertClassTeacher = async (req, classNo, section) => {
  if (req.user.role === "admin") return;
  const teacher = await getTeacher(req);
  const ok = await ClassRoom.exists({ classNo, section, classTeacher: teacher._id });
  if (!ok) throw httpError(403, "Only the class teacher of this class can do this.");
};

// Homework / notes / marks us subject ka teacher hi (ya admin)
export const assertSubjectTeacher = async (req, classNo, subject) => {
  if (req.user.role === "admin") return;
  const teacher = await getTeacher(req);
  const ok = await Subject.exists({ classNo, name: subject, teacher: teacher._id });
  if (!ok) throw httpError(403, "You are not assigned to teach this subject in this class.");
};

export const ensureClassRoom = async (classNo, section) => {
  const filter = { classNo, section };
  if (await ClassRoom.exists(filter)) return;
  try { await ClassRoom.create(filter); } catch (e) { if (e.code !== 11000) throw e; }
};
