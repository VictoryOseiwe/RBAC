import express from "express";
import { adminLogin, adminLogout } from "../controller/auth.controller.js";

const adminRoute = express.Router();

adminRoute.post("/login", adminLogin);
adminRoute.post("/logout", adminLogout);

export default adminRoute;
