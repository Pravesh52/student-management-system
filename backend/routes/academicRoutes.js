import express from "express";
import * as c from "../controllers/academicController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);

router.get("/classrooms", authorize("admin", "teacher"), c.listClassrooms);
router.post("/classrooms", authorize("admin"), c.createClassroom);
router.put("/classrooms/:id", authorize("admin"), c.setClassTeacher);
router.delete("/classrooms/:id", authorize("admin"), c.deleteClassroom);
router.get("/classrooms/:classNo/:section/students", authorize("admin", "teacher"), c.classStudents);

router.get("/subjects", c.listSubjects);
router.post("/subjects", authorize("admin"), c.createSubject);
router.put("/subjects/:id", authorize("admin"), c.updateSubject);
router.delete("/subjects/:id", authorize("admin"), c.deleteSubject);

router.get("/my-load", authorize("teacher"), c.myTeachingLoad);
export default router;
