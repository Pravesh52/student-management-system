import Notice from "../models/Notice.js";
import httpError from "../utils/httpError.js";
import { getStudent } from "../utils/access.js";

export const noticeFilterFor = async (req) => {
  const { role } = req.user;
  if (role === "admin") return {};
  if (role === "teacher") return { $or: [{ audience: { $in: ["all", "teacher"] } }, { createdBy: req.user._id }] };
  const s = await getStudent(req);
  return { audience: { $in: ["all", "student"] }, $and: [{ $or: [{ classNo: null }, { classNo: s.classNo }] }] };
};

export const listNotices = async (req, res) => {
  const items = await Notice.find(await noticeFilterFor(req)).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, items });
};

export const createNotice = async (req, res) => {
  const { title, message } = req.body;
  if (!title?.trim() || !message?.trim()) throw httpError(400, "Title and message are required.");
  let audience = req.body.audience || "all";
  if (!["all", "student", "teacher"].includes(audience)) throw httpError(400, "Invalid audience.");
  const classNo = req.body.classNo ? Number(req.body.classNo) : null;
  if (req.user.role === "teacher") audience = "student"; // teacher sirf students ko notice de sakta hai
  const notice = await Notice.create({
    title, message, audience, classNo,
    createdBy: req.user._id, createdByName: req.user.name, createdByRole: req.user.role
  });
  res.status(201).json({ success: true, item: notice });
};

export const deleteNotice = async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) throw httpError(404, "Notice not found.");
  if (req.user.role !== "admin" && String(notice.createdBy) !== String(req.user._id)) throw httpError(403, "You can delete only your own notices.");
  await notice.deleteOne();
  res.json({ success: true, message: "Notice deleted." });
};
