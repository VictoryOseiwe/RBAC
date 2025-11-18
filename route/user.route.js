import express from "express";
import {
  register,
  changePassword,
  getCurrentUser,
  login,
  logout,
  verifyEmail,
} from "../controller/auth.controller.js";
import { authenticateToken } from "../middleware/auth.middle.ware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", authenticateToken, logout);
router.post("/change-password", authenticateToken, changePassword);
router.get("/current-user", authenticateToken, getCurrentUser);
router.get("/verify-email/:token", verifyEmail);

export default router;
