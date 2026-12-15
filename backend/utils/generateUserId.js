import Counter from "../models/Counter.js";

const ROLE_CODE = { student: "S", teacher: "T" };

// Student: CF2026S0001   Teacher: CF2026T0001
// year = admission / joining year
const generateUserId = async (role, year = new Date().getFullYear()) => {
  const code = ROLE_CODE[role];
  if (!code) throw new Error("ID sirf student aur teacher ke liye auto-generate hoti hai.");

  const counter = await Counter.findOneAndUpdate(
    { _id: `${code}-${year}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `CF${year}${code}${String(counter.seq).padStart(4, "0")}`;
};

export default generateUserId;
