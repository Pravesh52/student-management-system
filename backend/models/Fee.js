import mongoose from "mongoose";

const MODES = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque"];

// Har payment ka apna record + receipt number (partial payment ke liye)
const paymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 1 },
  mode: { type: String, enum: MODES, default: "Cash" },
  paidOn: { type: Date, default: Date.now },
  receiptNo: { type: String },
  remarks: { type: String, trim: true, maxlength: 200 }
});

const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  amount: { type: Number, required: true, min: 1 },          // target / total fee
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ["pending", "partial", "paid"], default: "pending" },
  paidAmount: { type: Number, default: 0 },                  // ab tak kitna mila
  payments: [paymentSchema],
  paidOn: { type: Date },                                    // last payment date
  mode: { type: String, enum: MODES },                       // last payment mode
  receiptNo: { type: String },                               // last receipt
  remarks: { type: String, trim: true, maxlength: 200 }
}, { timestamps: true, toJSON: { virtuals: true } });

// Purane (partial se pehle ke) "paid" records bhi sahi chalein
feeSchema.virtual("paid").get(function () {
  if (this.status === "paid" && !this.paidAmount) return this.amount;
  return this.paidAmount || 0;
});
feeSchema.virtual("remaining").get(function () {
  return Math.max(0, this.amount - this.paid);
});
feeSchema.virtual("history").get(function () {
  if (this.payments.length) return this.payments;
  if (this.status === "paid") return [{ _id: "legacy", amount: this.amount, mode: this.mode, paidOn: this.paidOn, receiptNo: this.receiptNo }];
  return [];
});

export const PAYMENT_MODES = MODES;
export default mongoose.model("Fee", feeSchema);
