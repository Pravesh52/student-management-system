// Run: npm run seed:admin
// Pehla admin (CFADMIN01) banata hai. Password .env ke ADMIN_INITIAL_PASSWORD se aata hai.
import dotenv from "dotenv";
dotenv.config();

import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";

const run = async () => {
  const password = process.env.ADMIN_INITIAL_PASSWORD;
  if (!password || password.length < 8) {
    console.error("Set ADMIN_INITIAL_PASSWORD (min 8 chars) in .env first.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);

  const userId = "CFADMIN01";
  if (await User.exists({ userId })) {
    console.log(`${userId} already exists. Nothing to do.`);
  } else {
    await User.create({
      userId,
      name: process.env.ADMIN_NAME || "Principal",
      role: "admin",
      passwordHash: await bcrypt.hash(password, 12),
      mustChangePassword: true
    });
    console.log(`Admin created. Login ID: ${userId} (password change will be required on first login)`);
  }
  await mongoose.disconnect();
};

run().catch((e) => { console.error(e); process.exit(1); });
