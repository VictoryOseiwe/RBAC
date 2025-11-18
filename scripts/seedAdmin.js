import { Admin } from "../model/admin.model.js";
import { db } from "../config/db.js";
import readline from "readline";
import "dotenv/config";
import bcrypt from "bcryptjs";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (query) =>
  new Promise((resolve) => rl.question(query, resolve));

const seedAdmins = async () => {
  try {
    console.log("🚀 Starting Admin Seeding Process...\n");

    await db.authenticate();
    console.log("✅ Database connected successfully\n");

    // Sync models
    await db.sync();

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({
      where: { role: "admin" },
    });

    if (existingAdmin) {
      console.log("⚠️  Admin already exists!");
      console.log(`Email: ${existingAdmin.email}`);

      const answer = await question(
        "Do you want to create another admin? (yes/no): "
      );

      if (answer.toLowerCase() !== "yes" && answer.toLowerCase() !== "y") {
        console.log("\n✋ Seeding cancelled");
        rl.close();
        process.exit(0);
      }
    }

    console.log("\n📝 Creating Admin Account");
    console.log("================================\n");

    // Get admin details
    const adminEmail = await question("Enter admin email: ");
    const adminPassword = await question(
      "Enter admin password (min 8 chars): "
    );

    // Validate inputs
    if (!adminEmail || !adminPassword) {
      console.log("\n❌ All fields are required!");
      rl.close();
      process.exit(1);
    }

    if (adminPassword.length < 8) {
      console.log("\n❌ Password must be at least 8 characters long!");
      rl.close();
      process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Check if email already exists
    const existingAdminEmail = await Admin.findOne({
      where: { email: adminEmail.toLowerCase() },
    });

    if (existingAdminEmail) {
      console.log("\n❌ A Admin with this email already exists!");
      rl.close();
      process.exit(1);
    }

    // Create super admin
    const superAdmin = await Admin.create({
      email: adminEmail.toLowerCase(),
      password: hashedPassword,
      role: "admin",
    });

    console.log("\n✅ Super Admin created successfully!");
    console.log("================================");
    console.log(`ID: ${superAdmin.id}`);
    console.log(`Email: ${superAdmin.email}`);
    console.log(`Role: ${superAdmin.role}`);
    console.log("================================\n");

    console.log("✅ Seeding completed successfully!\n");
    console.log("You can now login with the credentials you provided.\n");

    rl.close();
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Error seeding admins:", error.message);
    rl.close();
    process.exit(1);
  }
};

// Handle Ctrl+C
rl.on("SIGINT", () => {
  console.log("\n\n✋ Seeding cancelled by Admin");
  rl.close();
  process.exit(0);
});

seedAdmins();
