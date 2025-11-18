import express from "express";
import cookieParser from "cookie-parser";
import { db } from "./config/db.js";
import helmet from "helmet";
import cors from "cors";
import "dotenv/config";
import "./model/admin.model.js";
import "./model/user.model.js";
import authRoutes from "./route/user.route.js";
import adminRoute from "./route/admin.route.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Test route
app.get("/", (req, res) => {
  res.send("RBAC Server is running");
});

app.use("/api/auth", authRoutes);
app.use("/api/auth/admin", adminRoute);

db.sync()
  .then(() => {
    console.log("Database synchronized");
  })
  .catch((error) => {
    console.error("Error synchronizing database:", error);
  });

// Start server
app.listen(PORT, async () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
