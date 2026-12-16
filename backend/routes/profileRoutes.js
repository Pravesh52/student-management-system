import express from "express";
import { getMyProfile, updateMyProfile } from "../controllers/profileController.js";
import { secured } from "../middleware/authMiddleware.js";
import { uploadPhoto } from "../middleware/uploadMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/", getMyProfile);
router.put("/", uploadPhoto, updateMyProfile);
export default router;
