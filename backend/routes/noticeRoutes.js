import express from "express";
import * as c from "../controllers/noticeController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/", c.listNotices);
router.post("/", authorize("admin", "teacher"), c.createNotice);
router.delete("/:id", authorize("admin", "teacher"), c.deleteNotice);
export default router;
