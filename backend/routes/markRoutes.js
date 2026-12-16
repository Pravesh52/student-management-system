import express from "express";
import * as c from "../controllers/markController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/exams", c.examList);
router.get("/sheet", authorize("admin", "teacher"), c.getMarkSheet);
router.post("/bulk", authorize("admin", "teacher"), c.saveMarks);
router.get("/my", authorize("student"), c.myResults);
router.get("/student/:id", authorize("admin", "teacher"), c.studentResults);
export default router;
