import { User } from "../model/user.model.js";
import { Admin } from "../model/admin.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import "dotenv/config";
import crypto from "crypto";
import { sendVerificationEmail } from "../util/email.js";

const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "15m" }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
};

// Register function
export const register = async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    // check for existing user
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // validate inputs
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // validate password length
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // create verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenExpires = Date.now() + 3600000; // 1 hour

    // send verification email
    await sendVerificationEmail(
      email,
      verificationToken,
      verificationTokenExpires
    );

    // create user
    const newUser = await User.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      verificationToken,
      verificationTokenExpires,
    });

    res.status(201).json({
      message: "User registered successfully. Please verify your email.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Registration error", error: error.message });
    console.error("Registration error:", error);
  }
};

// Login function for users
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // check if inputs are provided
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // Check for existing user
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    // Check if email is verified
    if (!user.isVerified) {
      return res.status(400).json({ message: "Email not verified" });
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid password" });
    }

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token in database
    user.refreshToken = [...user.refreshToken, refreshToken];
    await user.save();

    // Set refresh token as HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      message: "User logged in successfully",
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Login error", error: error.message });
    console.error("Login error:", error);
  }
};

// Logout function for users
export const logout = async (req, res) => {
  try {
    const { user } = req;

    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const isUser = await User.findByPk(user.id);
    if (!isUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Clear refresh tokens from database
    await isUser.update({ refreshToken: [] });

    // Clear cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
    });

    res.status(200).json({ message: "User logged out successfully" });
  } catch (error) {
    res.status(500).json({ message: "Logout error", error: error.message });
    console.error("Logout error:", error);
  }
};

// Change password function
export const changePassword = async (req, res) => {
  try {
    const { user } = req;
    const { currentPassword, newPassword } = req.body;

    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const isUser = await User.findByPk(user.id);
    if (!isUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Validate current password
    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      isUser.password
    );
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Validate new password length
    if (newPassword.length < 8) {
      return res
        .status(400)
        .json({ message: "New password must be at least 8 characters long" });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Update password in database
    await isUser.update({ password: hashedNewPassword });

    res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Change password error", error: error.message });
    console.error("Change password error:", error);
  }
};

// Get current user details
export const getCurrentUser = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Get current user error", error: error.message });
    console.error("Get current user error:", error);
  }
};

// verify email
export const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({ where: { verificationToken: token } });

    if (!user) {
      return res.status(404).json({ message: "Invalid or expired token" });
    }

    if (user.verificationTokenExpires < new Date()) {
      return res.status(400).json({ message: "Token has expired" });
    }

    await user.update({
      isVerified: true,
      verificationToken: null,
      verificationTokenExpires: null,
    });
    res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    console.error("Email verification error:", error);
    res.status(500).json({ message: "Could not verify email" });
  }
};

// Login function for admin
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for existing admin
    const admin = await Admin.findOne({ where: { email } });
    if (!admin) {
      return res.status(400).json({ message: "Admin not found" });
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid password" });
    }

    // Generate tokens
    const accessToken = generateAccessToken(admin);
    const refreshToken = generateRefreshToken(admin);

    // Store refresh token in database
    admin.refreshToken = [...admin.refreshToken, refreshToken];
    await admin.save();

    // Set refresh token as HTTP-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      message: "Admin logged in successfully",
      accessToken,
      admin: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Admin login error", error: error.message });
    console.error("Admin login error:", error);
  }
};

// Logout function for admin
export const adminLogout = async (req, res) => {
  try {
    const { user } = req;

    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const isAdmin = await Admin.findByPk(user.id);
    if (!isAdmin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Clear refresh tokens from database
    await isAdmin.update({ refreshToken: [] });

    // Clear cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "Strict",
    });

    res.status(200).json({ message: "Admin logged out successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Admin logout error", error: error.message });
    console.error("Admin logout error:", error);
  }
};
