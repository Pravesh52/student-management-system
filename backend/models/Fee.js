import mongoose from "mongoose";

const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  amount: { type: Number, required: true, min: 1 },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ["pending", "paid"], default: "pending" },
  paidOn: { type: Date },
  mode: { type: String, enum: ["Cash", "UPI", "Card", "Bank Transfer", "Cheque"] },
  receiptNo: { type: String },
  remarks: { type: String, trim: true, maxlength: 200 }
}, { timestamps: true });

export default mongoose.model("Fee", feeSchema);
