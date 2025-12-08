import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import path from "path";
import { fileURLToPath } from "url";

// Fix for __dirname in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.join(__dirname, "public");

const app = express();
// Load the YAML file
const swaggerDocument = YAML.load(path.join(__dirname, "./openapi.yaml"));
app.use(express.static(publicPath));

// Handle React Routing, return all requests to React app
app.get("*", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

// Serve documentation at /api-docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use(cors());

app.use(cors());
app.use(express.json()); // Parse JSON bodies

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true, // Add this if you face persistence issues, usually good for testing
  },
});

// 2. In-Memory Data Store
// Map<roomId, { roomId, language, createdAt, code, users: [] }>
const rooms = new Map();

// Helper: Default Code Template
const DEFAULT_CODE = `// JavaScript
console.log("Success");
`;

// 3. REST API Implementation (Based on OpenAPI Spec)

// GET /api/rooms - List active rooms
app.get("/api/rooms", (req, res) => {
  const roomList = Array.from(rooms.values()).map((r) => ({
    roomId: r.roomId,
    language: r.language,
    createdAt: r.createdAt,
    userCount: r.users.length,
  }));
  res.json(roomList);
});

// POST /api/rooms - Create a new room
app.post("/api/rooms", (req, res) => {
  const { hostUsername, defaultLanguage } = req.body;

  // Generate Room ID
  const roomId = uuidv4();

  const newRoom = {
    roomId,
    language: defaultLanguage || "javascript",
    createdAt: new Date().toISOString(),
    code: DEFAULT_CODE, // Initialize with default code
    users: [], // Users will be added via Socket join
  };

  rooms.set(roomId, newRoom);

  res.status(201).json({
    roomId: newRoom.roomId,
    language: newRoom.language,
    createdAt: newRoom.createdAt,
    userCount: 0,
    users: [],
  });
});

// GET /api/rooms/:roomId - Get room details
app.get("/api/rooms/:roomId", (req, res) => {
  const { roomId } = req.params;
  const room = rooms.get(roomId);

  if (!room) {
    return res.status(404).json({ error: "Room not found" });
  }

  res.json({
    ...room,
    userCount: room.users.length,
  });
});

// 4. Socket.IO Implementation

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // EVENT: JOIN
  socket.on("join-room", ({ roomId, username }) => {
    socket.join(roomId);

    // Check if room exists in memory (created via API)
    // If not, lazy-create it (to support direct link access without API call)
    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        roomId,
        language: "javascript",
        createdAt: new Date().toISOString(),
        code: DEFAULT_CODE,
        users: [],
      });
    }

    const room = rooms.get(roomId);

    // Add user to room state
    const user = {
      socketId: socket.id,
      username,
      joinedAt: new Date().toISOString(),
      isHost: room.users.length === 0, // First user is host
    };
    room.users.push(user);

    // Notify room about new user list
    io.to(roomId).emit("users-updated", room.users);

    // Send current code and language state to the NEW user
    socket.emit("code-update", room.code);
    socket.emit("language-update", room.language); // <--- ADD THIS

    // If you had a language-sync event, you'd emit it here too
    // socket.emit('language-update', room.language);

    console.log(`${username} joined room ${roomId}`);
  });

  // EVENT: CODE SYNC
  socket.on("code-change", ({ roomId, code }) => {
    const room = rooms.get(roomId);
    if (room) {
      // Update server state
      room.code = code;
      // Broadcast to everyone ELSE in room
      socket.to(roomId).emit("code-update", code);
    }
  });
  // LANGUAGE CHANGE (New Handler)
  socket.on("language-change", ({ roomId, language }) => {
    const room = rooms.get(roomId);
    if (room) {
      // Update server state
      room.language = language;
      // Broadcast to everyone ELSE in the room
      // (We also broadcast to sender to confirm, or just rely on local state)
      // Usually best to broadcast to room so everyone stays in sync
      io.to(roomId).emit("language-update", language);
    }
  });

  // EVENT: DISCONNECT
  socket.on("disconnect", () => {
    // Inefficient lookup, but fine for small scale.
    // Production would use a socketId -> roomId map.
    rooms.forEach((room, roomId) => {
      const userIndex = room.users.findIndex((u) => u.socketId === socket.id);
      if (userIndex !== -1) {
        const [removedUser] = room.users.splice(userIndex, 1);

        // Notify remaining users
        io.to(roomId).emit("users-updated", room.users);
        console.log(`${removedUser.username} left room ${roomId}`);

        // Clean up empty rooms (Optional)
        if (room.users.length === 0) {
          // rooms.delete(roomId);
          // Kept commented out: you might want to persist code for a bit
        }
      }
    });
  });
});

// At the bottom of server/index.js
const PORT = process.env.PORT || 3001;
server.listen(PORT, "0.0.0.0", () => {
  // <--- Added '0.0.0.0'
  console.log(`Server API & Socket running on port ${PORT}`);
});
