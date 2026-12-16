import fs from "fs";
import path from "path";

export const pick = (obj = {}, keys = []) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

export const escapeRegex = (s = "") => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const isDateStr = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
export const todayStr = () => new Date().toISOString().slice(0, 10);

// Indian academic year: April se March. Example: Dec 2026 -> "2026-27"
export const currentAcademicYear = (d = new Date()) => {
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
};

export const gradeFor = (percent) => {
  if (percent >= 90) return "A+";
  if (percent >= 80) return "A";
  if (percent >= 70) return "B+";
  if (percent >= 60) return "B";
  if (percent >= 50) return "C";
  if (percent >= 40) return "D";
  return "F";
};

// Form se aayi khali string ko undefined/null me badalna (date, number fields ke liye)
export const clean = (obj = {}) =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));

export const removeUploadedFile = (url) => {
  if (!url || !url.startsWith("/uploads/")) return;
  const file = path.resolve("uploads", path.basename(url));
  fs.unlink(file, () => {});
};
