import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import Room from "./models/RoomModel.js";

dotenv.config();

const app = express();

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
).split(",");

app.use(
  cors({
    origin: allowedOrigins,
  }),
);

app.use(express.json());
// Create HTTP server
const httpServer = createServer(app);

// Attach Socket.IO
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

app.get("/", (req, res) => {
  res.send("codecollab backend is running");
});

// Code execution API

app.post("/run", async (req, res) => {
  try {
    const { code, language, input } = req.body;

    console.log("received input", input);

    const Languageids = {
      cpp: 105,
      python: 100,
      java: 91,
    };

    const Languageid = Languageids[language];

    if (!Languageid) {
      return res.status(400).json({
        error: "Unsupported language",
      });
    }

    const response = await fetch(
      "https://ce.judge0.com/submissions?base64_encoded=false&wait=true",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source_code: code,
          language_id: Languageid,
          stdin: input || "",
        }),
      },
    );

    const responseText = await response.text();

    if (!response.ok) {
      console.log("Judge0 error:", response.status, responseText);

      return res.status(502).json({
        error:
          "Code execution service is temporarily unavailable. Please try again.",
      });
    }

    const result = JSON.parse(responseText);

    res.json({
      output: result.stdout || "",
      error: result.stderr || result.compile_output || "",
      status: result.status?.description || "Unknown",
      time: result.time || "0",
      memory: result.memory || 0,
    });
  } catch (error) {
    console.error("Execution error:", error);

    res.status(500).json({
      error: "Code execution failed",
    });
  }
});


// Create room API
app.post("/create-room", async (req, res) => {
  try {
    const { roomId, language } = req.body;

    const newRoom = new Room({
      roomId: roomId,
      language: language || "cpp",
    });

    await newRoom.save();

    res.status(201).json({
      message: "Room created successfully",
      room: newRoom,
    });
  } catch (error) {
    console.log("Room creation error:", error);

    res.status(500).json({
      error: "Failed to create room",
    });
  }
});

// Find room API
app.get("/room/:roomId", async (req, res) => {
  try {
    const room = await Room.findOne({
      roomId: req.params.roomId,
    });

    if (!room) {
      return res.status(404).json({
        error: "Room not found",
      });
    }

    res.json({
      message: "Room found",
      room: room,
    });
  } catch (error) {
    console.log("Room search error:", error);

    res.status(500).json({
      error: "Failed to find room",
    });
  }
});

// SOCKET.IO CONNECTION
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Join a coding room
  socket.on("join-room", async (roomId) => {
    try {
      if (typeof roomId !== "string" || !roomId.trim()) {
        return socket.emit("room-error", "Invalid room ID");
      }

      const room = await Room.findOne({
        roomId: roomId.trim(),
      });

      if (!room) {
        return socket.emit("room-error", "Room not found");
      }

      socket.join(roomId.trim());
      socket.data.roomId = roomId.trim();

      console.log("User joined room:", roomId);

      socket.emit("joined-room", roomId);

      socket.to(roomId.trim()).emit("user-joined", {
        socketId: socket.id,
      });
    } catch (error) {
      console.log("Socket room error:", error);
      socket.emit("room-error", "Could not join room");
    }
  });
  // Receive code changes and broadcast to other users
  socket.on("code-change", (data) => {
    const roomId = socket.data.roomId;
    console.log("Sender12:", socket.id);
    console.log("Room:", roomId);

    console.log(
      "Connected clients:",
      io.sockets.adapter.rooms.get(roomId)?.size,
    );
    if (!roomId || typeof data?.code !== "string") {
      return;
    }

    socket.to(roomId).emit("code-update", {
      code: data.code,
    });
  });

  // User disconnects
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    const roomId = socket.data.roomId;

    if (roomId) {
      socket.to(roomId).emit("user-left", {
        socketId: socket.id,
      });
    }
  });
});

// Connect MongoDB and start server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");
    console.log("Database name:", mongoose.connection.name);

    httpServer.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
}

startServer();
