import express from "express";
import {
  register,
  changePassword,
  getCurrentUser,
  login,
  logout,
  verifyEmail,
} from "../controller/auth.controller.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.post("/change-password", changePassword);
router.get("/current-user", getCurrentUser);
router.get("/verify-email/:token", verifyEmail);

export default router;
