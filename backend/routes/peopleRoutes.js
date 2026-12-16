import express from "express";
import { makePeopleController } from "../controllers/peopleController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";
import { uploadPhoto } from "../middleware/uploadMiddleware.js";

// type = "student" | "teacher"  ->  /api/students  ya  /api/teachers (sirf admin)
export default (type) => {
  const c = makePeopleController(type);
  const router = express.Router();
  router.use(secured, authorize("admin"));
  router.get("/", c.list);
  router.post("/", uploadPhoto, c.create);
  router.get("/:id", c.get);
  router.put("/:id", uploadPhoto, c.update);
  router.patch("/:id/status", c.setStatus);
  router.post("/:id/reset-password", c.resetPassword);
  router.delete("/:id", c.remove);
  return router;
};
