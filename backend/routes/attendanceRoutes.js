import express from "express";
import * as c from "../controllers/attendanceController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/sheet", authorize("admin", "teacher"), c.getSheet);
router.post("/", authorize("admin", "teacher"), c.saveAttendance);
router.get("/report", authorize("admin", "teacher"), c.classReport);
router.get("/my", authorize("student"), c.myAttendance);
router.get("/student/:id", authorize("admin", "teacher"), c.studentAttendance);
export default router;
