import { randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../model/user.model.js";
import { generateTokens, hashRefreshToken } from "./auth.controller.js";

const providers = {
  google: {
    key: "GOOGLE_CLIENT_ID",
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    keys: createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs")),
  },
  apple: {
    key: "APPLE_CLIENT_ID",
    issuer: "https://appleid.apple.com",
    keys: createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys")),
  },
};

const Challenge = mongoose.model("LoginChallenge", new mongoose.Schema({
  _id: String,
  expires: { type: Date, expires: 0 },
}));
const random = () => randomBytes(32).toString("hex");
const options = () => ({
  httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth/social",
});

export async function beginSocial(req, res) {
  res.set("Cache-Control", "no-store");
  const emailSignup = Boolean(process.env.EMAIL?.trim() && process.env.BREVO_API_KEY?.trim());
  const clients = {};
  for (const [name, { key }] of Object.entries(providers)) {
    if (process.env[key]?.trim()) clients[name] = process.env[key].trim();
  }
  if (!Object.keys(clients).length) return res.json({ clients, emailSignup });
  const nonce = random();
  const binding = random();
  const maxAge = 600000;
  await Challenge.create({ _id: binding + nonce, expires: new Date(Date.now() + maxAge) });
  res.cookie("loginBinding", binding, { ...options(), maxAge });
  res.json({ clients, emailSignup, nonce });
}

export async function verifyIdentity(token, provider, audience, nonce, keys = providers[provider]?.keys) {
  if (!Object.hasOwn(providers, provider) || !audience || !nonce) throw Error("Invalid provider");
  const { payload } = await jwtVerify(token, keys, {
    issuer: providers[provider].issuer, audience, algorithms: ["RS256"],
    requiredClaims: ["sub", "exp", "iat", "nonce"], maxTokenAge: "10m",
  });
  if (payload.nonce !== nonce || typeof payload.sub !== "string" || !payload.sub ||
      ![true, "true"].includes(payload.email_verified) || typeof payload.email !== "string" ||
      !/^[^@\s]+@[^@\s]+$/.test(payload.email)) throw Error("Unverified identity");
  return { subject: provider + ":" + payload.sub, email: payload.email.trim().toLowerCase() };
}

export async function finishSocial(req, res) {
  const { provider, token, nonce } = req.body || {};
  const binding = req.cookies.loginBinding;
  const audience = typeof provider === "string" && Object.hasOwn(providers, provider)
    ? process.env[providers[provider].key]?.trim() : null;
  const reject = () => res.status(400).json({ message: "Sign-in expired or invalid. Please try again." });
  if (!audience || !binding || typeof token !== "string" || typeof nonce !== "string" ||
      !/^[a-f0-9]{64}$/.test(nonce) || token.length > 12000) return reject();
  let identity;
  try {
    identity = await verifyIdentity(token, provider, audience, nonce);
  } catch {
    return reject();
  }
  if (!await Challenge.findOneAndDelete({ _id: binding + nonce, expires: { $gt: new Date() } })) return reject();
  res.clearCookie("loginBinding", options());
  const { subject, email } = identity;
  let user = await User.findOne({ socialSubject: subject });
  // Never link an existing password or other provider account by email alone.
  if (!user) {
    try {
      user = await User.create({
        socialSubject: subject, email, name: "Chat-" + random().slice(0, 10),
        password: await bcrypt.hash(random(), 10),
      });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: "Use the original sign-in method for this email." });
      throw err;
    }
  }
  const { accessToken, refreshToken } = generateTokens(user._id);
  user.refreshToken = hashRefreshToken(refreshToken);
  await user.save();
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 86400000, path: "/",
  });
  res.set("Cache-Control", "no-store").json({
    accessToken, user: { _id: user._id, name: user.name, email: user.email, avatar: user.avatar, provider },
  });
}
