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

async function startServer() {
  try {

    await connectDB(MONGO_URI);

    const { io, onlineUsers } = await socketHandler(server);
    app.set("io", io);
    app.set("onlineUsers", onlineUsers);

    console.log("Socket.io initialized successfully");

    // Start server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Socket.io ready on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

app.get("/", (req, res) => {
  res.send("Server is alive");
});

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
