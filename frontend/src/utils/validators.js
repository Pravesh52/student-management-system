export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const required = (value) => String(value ?? "").trim().length > 0;
export const getInitials = (name = "") => name.split(" ").filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join("");
export const formatDate = (date) => date ? new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
export const getId = (item) => item?._id || item?.id;

export function validatePassword(password = "") {
  if (password.length < 8) return "Password must contain at least 8 characters.";
  if (!/\d/.test(password)) return "Password must contain at least one number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Password must contain at least one special character.";
  return "";
}

export const inr = (n = 0) => `₹${Number(n).toLocaleString("en-IN")}`;
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
export const isOverdue = (d) => d && new Date(d).getTime() + 864e5 < Date.now();
export const classLabel = (p) => (p ? `${p.classNo}-${p.section}` : "—");
