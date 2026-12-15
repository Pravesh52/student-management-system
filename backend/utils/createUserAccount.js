import bcrypt from "bcryptjs";
import User from "../models/User.js";
import generateUserId from "./generateUserId.js";
import generateTempPassword from "./generatePassword.js";

// Student/Teacher register karte waqt use hoga (Step 2).
// Plain temp password sirf ek baar return hota hai, DB me sirf hash jaata hai.
export const createUserAccount = async ({ name, role, year }) => {
  const userId = await generateUserId(role, year);
  const tempPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  const user = await User.create({ userId, name, role, passwordHash, mustChangePassword: true });
  return { user, tempPassword };
};
