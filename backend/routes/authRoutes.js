import express from "express";
import rateLimit from "express-rate-limit";
import { login, getCurrentUser, changePassword } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateLogin, validateChangePassword } from "../validators/authValidator.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again after 15 minutes." }
});

router.post("/login", authLimiter, validateLogin, login);
router.get("/me", protect, getCurrentUser);
router.put("/change-password", protect, validateChangePassword, changePassword);

export default router;
