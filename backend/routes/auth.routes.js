import { beginSocial, finishSocial } from "../controllers/social.js";
import express from "express";
import { login, refreshAccessToken, logout } from "../controllers/auth.controller.js";

const router = express.Router();

// Authentication routes
router.get("/social", beginSocial);
router.post("/social", finishSocial);
router.post("/login", login);
router.post("/refresh-token", refreshAccessToken);
router.post("/logout", logout);


export default router;
