import express from "express";
import * as c from "../controllers/homeworkController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";
import { uploadDocument } from "../middleware/uploadMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/", c.listHomework);
router.post("/", authorize("teacher"), uploadDocument, c.createHomework);
router.put("/submissions/:sid/grade", authorize("admin", "teacher"), c.gradeSubmission);
router.get("/:id/submissions", authorize("admin", "teacher"), c.homeworkSubmissions);
router.post("/:id/submit", authorize("student"), uploadDocument, c.submitHomework);
router.put("/:id", authorize("admin", "teacher"), c.updateHomework);
router.delete("/:id", authorize("admin", "teacher"), c.deleteHomework);
export default router;
