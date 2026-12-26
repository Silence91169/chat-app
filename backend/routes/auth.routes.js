import { beginSocial, finishSocial } from "../controllers/social.js";
import express from "express";
import { login, refreshAccessToken, logout } from "../controllers/auth.controller.js";
import { sendOtp, resendOtp, verifyOtp } from "../controllers/authOtp.controller.js";

const router = express.Router();

// Authentication routes
router.get("/social", beginSocial);
router.post("/social", finishSocial);
router.post("/login", login);
router.post("/refresh-token", refreshAccessToken);
router.post("/logout", logout);

// OTP-based signup routes
router.post("/send-otp", sendOtp);
router.post("/resend-otp", resendOtp);
router.post("/verify-otp", verifyOtp);

export default router;
