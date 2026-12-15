import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { protect, authorize, requirePasswordChanged } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/stats", protect, requirePasswordChanged, authorize("admin"), getDashboardStats);

export default router;
