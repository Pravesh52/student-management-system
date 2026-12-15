import mongoose from "mongoose";

// Har (role + year) ke liye alag serial counter. Atomic increment hota hai,
// isliye 2 students ko kabhi same ID nahi milegi.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. "S-2026"
  seq: { type: Number, default: 0 }
});

export default mongoose.model("Counter", counterSchema);
