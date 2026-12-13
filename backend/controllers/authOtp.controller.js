import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import SignupOtp from "../model/signupOtp.model.js";
import User from "../model/user.model.js";
import { sendOTPEmail } from "../utils/sendEmail.js";
import { generateTokens, hashRefreshToken } from "./auth.controller.js";

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export const generateOTP = () => {
  return randomInt(100000, 1000000).toString();
};


export const sendOtp = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const { password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please provide all fields" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const exists = await User.findOne({ $or: [{ email }, { name }] });
    if (exists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const recentOtp = await SignupOtp.findOne({
      email,
      createdAt: { $gt: new Date(Date.now() - OTP_RESEND_COOLDOWN_MS) },
    });
    if (recentOtp) {
      return res.status(429).json({ message: "Please wait before requesting another OTP" });
    }

    await SignupOtp.deleteMany({ email });

    const hashedPassword = await bcrypt.hash(password, 10);

    const otp = generateOTP();
    const hashedOtp = await bcrypt.hash(otp, 10);

    await SignupOtp.create({
      name,
      email,
      hashedPassword,
      otp: hashedOtp,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });

    const emailResult = await sendOTPEmail(email, otp);
    
    if (!emailResult.success) {
      // Clean up the OTP record if email fails
      await SignupOtp.deleteOne({ email });
      console.error("Failed to send OTP email");
      return res.status(502).json({ message: "Failed to send OTP email. Please try again." });
    }

    res.json({ message: "OTP sent to your email" });

  } catch (error) {
    console.error("❌ Send OTP error:", error);
    res.status(500).json({ message: "Failed to send OTP" });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !/^\d{6}$/.test(otp || "")) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const signupData = await SignupOtp.findOne({ email });
    if (!signupData) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    if (signupData.expiresAt < Date.now()) {
      await SignupOtp.deleteOne({ email });
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    if (signupData.attempts >= MAX_OTP_ATTEMPTS) {
      await SignupOtp.deleteOne({ email });
      return res.status(429).json({ message: "Too many OTP attempts. Request a new code." });
    }

    const isMatch = await bcrypt.compare(otp, signupData.otp);
    if (!isMatch) {
      signupData.attempts = (signupData.attempts || 0) + 1;
      if (signupData.attempts >= MAX_OTP_ATTEMPTS) {
        await SignupOtp.deleteOne({ email });
        return res.status(429).json({ message: "Too many OTP attempts. Request a new code." });
      }
      await signupData.save();
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const newUser = await User.create({
      name: signupData.name,
      email: signupData.email,
      password: signupData.hashedPassword
    });

    const { accessToken, refreshToken } = generateTokens(newUser._id);

    newUser.refreshToken = hashRefreshToken(refreshToken);
    await newUser.save();

    await SignupOtp.deleteOne({ email });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      accessToken,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        avatar: newUser.avatar
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "OTP verification failed" });
  }
};
