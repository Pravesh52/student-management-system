import express from "express";
import * as c from "../controllers/leaveController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);
router.post("/", authorize("student"), c.applyLeave);
router.get("/my", authorize("student"), c.myLeaves);
router.get("/", authorize("admin", "teacher"), c.listLeaves);
router.put("/:id/decision", authorize("admin", "teacher"), c.decideLeave);
export default router;
