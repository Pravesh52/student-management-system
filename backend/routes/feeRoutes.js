import express from "express";
import * as c from "../controllers/feeController.js";
import { secured, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(secured);
router.get("/my", authorize("student"), c.myFees);
router.get("/receipt/:id", authorize("admin", "student"), c.getReceipt);
router.get("/", authorize("admin"), c.listFees);
router.post("/", authorize("admin"), c.createFee);
router.put("/:id/pay", authorize("admin"), c.markPaid);
router.delete("/:id", authorize("admin"), c.deleteFee);
export default router;
