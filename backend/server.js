import { removeSmokeFixtures } from "./admin/removeSmokeFixtures.js";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import usersRoutes from "./routes/users.routes.js";
import connectDB from "./config/db.js";
import http from "http";
import socketHandler from "./socket/index.js";
import friendRoutes from "./routes/friend.routes.js";
import messagesRoutes from "./routes/messages.routes.js";
import roomsRoutes from "./routes/room.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import multer from "multer";
import mongoose from "mongoose";
import { readiness } from "./utils/readiness.js";


dotenv.config();

const app = express();

const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const allowedOrigins = [process.env.FRONTEND_URL, "http://localhost:5173"].filter(Boolean);

// Middleware
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));

const status = () => readiness(process.env, mongoose.connection.readyState === 1);
const unavailable = { message: "Chat service is temporarily unavailable" };

app.get("/health/live", (_req, res) => res.json({ live: true }));
app.get("/health/ready", (_req, res) => {
  const flags = status();
  res.set("Cache-Control", "no-store").status(flags.chat ? 200 : 503).json(flags);
});
app.get("/", (_req, res) => {
  if (!status().chat) return res.status(503).json(unavailable);
  res.send("Server is alive");
});

app.use("/api", (_req, res, next) => {
  if (!status().chat) return res.status(503).json(unavailable);
  next();
});

async function startServer() {
  if (MONGO_URI && readiness(process.env, true).chat) {
    await connectDB(MONGO_URI);
    removeSmokeFixtures().catch(() => console.error("Smoke fixture removal incomplete"));
    const { io, onlineUsers } = await socketHandler(server);
    app.set("io", io);
    app.set("onlineUsers", onlineUsers);
  } else {
    console.error("Chat disabled. Configure MONGO_URI and both token secrets.");
  }
  server.listen(PORT, "0.0.0.0", () => console.log("Server listening on port", PORT));
}

// Routes - registered BEFORE server starts
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/rooms", roomsRoutes);
app.use("/api/profile", profileRoutes);

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Avatar must be 5 MB or smaller"
      : "Only one JPEG, PNG, or WebP avatar is allowed";
    return res.status(400).json({ message });
  }

  return next(error);
});

app.use((error, req, res, next) => {
  console.error("Unhandled request error:", error);
  if (res.headersSent) return next(error);
  return res.status(500).json({ message: "Internal server error" });
});

startServer();
