require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

// Test accounts for the README. Safe to re-run: existing accounts are
// skipped, so nothing gets duplicated.
const accounts = [
  {
    name: "Admin",
    email: "admin@example.com",
    password: "Admin@123",
    role: "admin",
  },
  {
    name: "Sales Person",
    email: "sales@example.com",
    password: "Sales@123",
    role: "sales",
  },
  {
    name: "Test Customer",
    email: "user@example.com",
    password: "User@123",
    role: "user",
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    for (const account of accounts) {
      const exists = await User.findOne({ email: account.email });
      if (exists) {
        console.log(`Skipped (already exists): ${account.email}`);
        continue;
      }

      const hashedPassword = await bcrypt.hash(account.password, 10);
      await User.create({ ...account, password: hashedPassword });
      console.log(`Created ${account.role}: ${account.email}`);
    }

    console.log("Seeding done");
    process.exit(0);
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exit(1);
  }
};

seed();