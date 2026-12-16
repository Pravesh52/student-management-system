import express from "express";
import { adminDashboard, teacherDashboard, studentDashboard } from "../controllers/dashboardController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/admin", authorize("admin"), adminDashboard);
router.get("/teacher", authorize("teacher"), teacherDashboard);
router.get("/student", authorize("student"), studentDashboard);
export default router;
