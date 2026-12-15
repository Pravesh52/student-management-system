import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { validatePasswordStrength } from "../utils/passwordRules.js";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const createToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES_IN || "1d"
});

const publicUser = (user) => ({
  id: user._id,
  userId: user.userId,
  name: user.name,
  role: user.role,
  mustChangePassword: user.mustChangePassword
});

export const login = async (req, res, next) => {
  try {
    const userId = String(req.body.userId || "").trim().toUpperCase();
    const { password, role } = req.body;

    const user = await User.findOne({ userId }).select("+passwordHash");
    const invalid = () => res.status(401).json({ success: false, message: "Invalid ID or password." });

    if (!user) return invalid();

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Your account is deactivated. Contact the school office." });
    }

    if (user.isLocked) {
      const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(423).json({ success: false, message: `Account locked. Try again in ${mins} minute(s).` });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      user.failedAttempts += 1;
      if (user.failedAttempts >= MAX_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        user.failedAttempts = 0;
      }
      await user.save();
      return invalid();
    }

    // Password sahi hai, ab check karo ki ID isi portal ki hai ya nahi
    // (student ID se teacher login nahi khulega, admin sirf /admin se)
    if (user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This ID is not registered as ${role}. Please use the correct login page.`
      });
    }

    user.failedAttempts = 0;
    user.lockUntil = null;
    await user.save();

    res.json({
      success: true,
      message: "Login successful.",
      token: createToken(user._id),
      user: publicUser(user)
    });
  } catch (error) { next(error); }
};

export const getCurrentUser = (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
};

// Old password verify -> new password save
export const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword, confirmPassword } = req.body;

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: "New password and confirm password do not match." });
    }
    const weak = validatePasswordStrength(newPassword);
    if (weak) return res.status(400).json({ success: false, message: weak });

    const user = await User.findById(req.user._id).select("+passwordHash");

    if (!(await bcrypt.compare(oldPassword, user.passwordHash))) {
      return res.status(400).json({ success: false, message: "Old password is incorrect." });
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      return res.status(400).json({ success: false, message: "New password must be different from the old password." });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date();
    await user.save();

    // naya token do, purane invalid ho jayenge
    res.json({
      success: true,
      message: "Password changed successfully.",
      token: createToken(user._id),
      user: publicUser(user)
    });
  } catch (error) { next(error); }
};
