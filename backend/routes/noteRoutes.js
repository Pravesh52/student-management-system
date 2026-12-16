import express from "express";
import * as c from "../controllers/noteController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";
import { uploadDocument } from "../middleware/uploadMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/", c.listNotes);
router.post("/", authorize("teacher"), uploadDocument, c.createNote);
router.delete("/:id", authorize("admin", "teacher"), c.deleteNote);
export default router;
