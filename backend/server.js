require("dotenv").config(); // Load env first

const express = require("express");
const { createServer } = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("./config/jwt");
const cookieParser = require("cookie-parser");
const cookie = require("cookie");
const session = require("express-session");
const passport = require("./config/passport");

// Import services
const {
  connectDatabase,
  disconnectDatabase,
  prisma,
} = require("./services/database");
const userService = require("./services/userService");
const roomService = require("./services/roomService");
const messageService = require("./services/messageService");
const ContextManager = require("./services/contextManager");
const AIProvider = require("./services/aiProvider");

const app = express();
const server = createServer(app);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Initialize AI Provider with default model
const defaultModelKey = process.env.DEFAULT_AI_MODEL || "llama-4-scout";
const aiProvider = new AIProvider(defaultModelKey);
const contextManager = new ContextManager(aiProvider);

// ✅ Store user model preferences
const userModelPreferences = new Map();

// Middleware
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true, // allow HttpOnly cookies to be sent
  })
);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: process.env.NODE_ENV === "production" },
  })
);

app.use(passport.initialize());
app.use(passport.session());

// Add preflight handler for all routes
app.options("*", cors());

// Add a test route to verify CORS
app.get("/api/test", (req, res) => {
  res.json({
    message: "CORS is working!",
    origin: req.headers.origin,
    timestamp: new Date().toISOString(),
  });
});

// ——— Mount your auth routes ———
app.use("/auth", require("./routes/auth"));

// Update Socket.IO CORS too (around line 35)
const io = new Server(server, {
  cors: {
    origin:
      process.env.NODE_ENV === "production"
        ? [
            "https://chat-app-pink-eta.vercel.app", // Your actual Vercel URL
            "https://chat-app-production-f384.up.railway.app", // Your Railway URL
          ]
        : "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// ✅ GLOBAL user tracking - Move outside socket handler
const roomUsers = new Map(); // roomId -> Set of userIds
const userSockets = new Map(); // userId -> Set of socketIds
const userAIModes = new Map(); // ✅ NEW: roomId -> boolean (AI mode state)

io.use(async (socket, next) => {
  try {
    // parse cookies from handshake headers
    const raw = socket.handshake.headers.cookie || "";
    const cookies = cookie.parse(raw);
    const token = cookies.token;

    if (!token) {
      return next(new Error("Authentication token required"));
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await userService.getUserById(decoded.userId);
    if (!user) {
      return next(new Error("User not found"));
    }

    socket.userId = user.id;
    socket.username = user.username;
    socket.user = user;

    console.log(`✅ User authenticated via cookie: ${user.username}`);
    next();
  } catch (err) {
    console.error("❌ Socket auth error:", err.message);
    next(new Error("Authentication failed"));
  }
});

// ✅ Update shouldTriggerAI to accept userId parameter
function shouldTriggerAI(message, userId) {
  // Manual triggers (always work)
  const manualTriggers = [
    message.toLowerCase().includes("@ai"),
    message.toLowerCase().includes("/ai"),
    message.toLowerCase().startsWith("ai "),
    message.toLowerCase().includes("bot"),
  ];

  const hasManualTrigger = manualTriggers.some((trigger) => trigger);

  // ✅ Check if user has AI mode enabled
  const userAiMode = userAIModes.get(userId) || false;

  // Auto-trigger if user has AI mode enabled
  const shouldAutoTrigger = userAiMode && message.length > 3;

  console.log(
    `🤖 AI Trigger Check - User: ${userId}, Message: "${message}", Manual: ${hasManualTrigger}, Auto: ${shouldAutoTrigger}, AI Mode: ${userAiMode}`
  );

  return hasManualTrigger || shouldAutoTrigger;
}

// Socket.IO handlers with database integration
io.on("connection", (socket) => {
  console.log(`✅ User connected: ${socket.username} (${socket.id})`);

  // ✅ Track user socket connections
  if (!userSockets.has(socket.userId)) {
    userSockets.set(socket.userId, new Set());
  }
  userSockets.get(socket.userId).add(socket.id);

  // ✅ Fix the ai-mode-toggle handler in the socket connection
  socket.on("ai-mode-toggle", (data) => {
    const { enabled, room } = data;
    const roomId = room || socket.currentRoom;

    // ✅ Store AI mode state for this USER (not just room)
    userAIModes.set(socket.userId, enabled);
    socket.aiMode = enabled; // ✅ Also store on socket for quick access

    console.log(
      `🤖 AI Mode ${enabled ? "ENABLED" : "DISABLED"} for user ${
        socket.user.username
      } (${socket.userId})`
    );

    if (roomId) {
      socket.join(roomId);
      socket.to(roomId).emit("ai-mode-changed", {
        enabled,
        user: socket.user.username,
        userId: socket.userId,
        roomId,
      });
    }
  });

  // ✅ Update the socket connection handler to restore AI mode state
  socket.on("join-room", async (roomId) => {
    try {
      console.log(`👤 ${socket.username} attempting to join room: ${roomId}`);

      // Check if room exists
      let room = await roomService.getRoomById(roomId);

      if (!room) {
        console.log(`🏠 Room ${roomId} doesn't exist, creating it...`);

        const roomSlug = generateRoomSlug();

        room = await roomService.createRoom(
          {
            id: roomId,
            name: roomSlug,
            description: `Chat room ${roomSlug}`,
            isPrivate: false,
          },
          socket.userId
        );
        console.log(`✅ Created new room: ${roomId} with name: ${roomSlug}`);
      }

      // ✅ Track users in room
      if (!roomUsers.has(roomId)) {
        roomUsers.set(roomId, new Set());
      }

      const wasAlreadyInRoom = roomUsers.get(roomId).has(socket.userId);
      roomUsers.get(roomId).add(socket.userId);

      // Join the socket room
      socket.join(roomId);
      socket.currentRoom = roomId;

      // ✅ Restore AI mode state for this user
      socket.aiMode = userAIModes.get(socket.userId) || false;
      console.log(
        `🤖 Restored AI mode for ${socket.username}: ${socket.aiMode}`
      );

      // In the getRoomMessages function or wherever you're fetching messages
      const messages = await messageService.getRoomMessages(roomId);
      const formattedMessages = messages
        .filter((msg) => msg.type !== "SYSTEM")
        .map((msg) => ({
          id: msg.id,
          user: msg.author?.username || "AI",
          userId: msg.authorId,
          text: msg.content,
          timestamp: msg.createdAt,
          type: msg.type,
          isAI: msg.type === "AI_RESPONSE",
          isSystem: false,
          replyTo: msg.replyTo
            ? {
                id: msg.replyTo.id,
                content: msg.replyTo.content,
                authorId: msg.replyTo.authorId,
                user:
                  msg.replyTo.author?.username ||
                  (msg.replyTo.type === "AI_RESPONSE" ? "collab" : null),
                author: {
                  username:
                    msg.replyTo.author?.username ||
                    (msg.replyTo.type === "AI_RESPONSE" ? "collab" : "Unknown"),
                },
                isAI: msg.replyTo.type === "AI_RESPONSE",
              }
            : null,
        }));

      const uniqueUserCount = roomUsers.get(roomId).size;

      const roomInfo = {
        id: room.id,
        name: room.name,
        memberCount: uniqueUserCount,
      };

      // Send room history to the user
      socket.emit("room-history", {
        messages: formattedMessages,
        roomInfo: roomInfo,
      });

      // Broadcast user count update to ALL users in room
      io.to(roomId).emit("room-user-count", {
        count: uniqueUserCount,
        roomId: roomId,
      });

      // Only send join notification if user wasn't already in room
      if (!wasAlreadyInRoom) {
        socket.to(roomId).emit("user-joined", {
          user: socket.username,
          message: `${socket.username} joined the room`,
          timestamp: new Date(),
        });
      }

      console.log(
        `✅ ${socket.username} joined room ${roomId} (${uniqueUserCount} unique users)`
      );
    } catch (error) {
      console.error(`❌ Error joining room ${roomId}:`, error);
      socket.emit("error", {
        code: "JOIN_ROOM_ERROR",
        message: "Failed to join room",
        details: error.message,
      });
    }
  });

  // ✅ Updated generateSmartRoomName function
  async function generateSmartRoomName(messages, aiProviderInstance) {
    try {
      if (!messages || messages.length < 3) {
        console.log(
          "❌ Not enough messages for smart naming:",
          messages?.length || 0
        );
        return null;
      }

      const recentMessages = messages.slice(-5).map((msg) => ({
        role: msg.type === "AI_RESPONSE" ? "assistant" : "user",
        content: msg.content.slice(0, 150), // Truncate for naming
      }));

      console.log("🤖 Generating smart room name...");

      // Use a simple, direct approach for room naming
      const namingMessages = [
        {
          role: "system",
          content:
            "Generate a short, descriptive room title (3-4 words max) based on the conversation topic. Examples: 'React Tutorial Chat', 'Weekend Plans Discussion', 'JavaScript Debugging Help'. Return ONLY the title, no quotes or explanation.",
        },
        ...recentMessages,
      ];

      const stream = await aiProviderInstance.generateResponse(namingMessages, {
        maxTokens: 30,
        temperature: 0.7,
      });

      let title = "";
      for await (const chunk of stream) {
        const content = chunk.choices?.[0]?.delta?.content || "";
        if (content) {
          title += content;
        }
      }

      title = title.trim().replace(/['"]/g, "");
      console.log("🎯 Generated title:", title);

      if (title && title.length >= 3 && title.length <= 60) {
        const cleanTitle = title.replace(/[<>{}[\]\\\/]/g, "").trim();
        if (cleanTitle.length > 0) {
          console.log("✅ Title validation passed:", cleanTitle);
          return cleanTitle;
        }
      }

      console.log("❌ Title validation failed for:", title);
      return null;
    } catch (error) {
      console.error("❌ Smart naming error:", error);
      return null;
    }
  }

  // Handle model preference changes
  socket.on("set-model-preference", (data) => {
    const { modelKey } = data;
    userModelPreferences.set(socket.userId, modelKey);
    console.log(`🔄 User ${socket.username} switched to model: ${modelKey}`);

    socket.emit("model-preference-updated", {
      modelKey,
      success: true,
    });
  });

  // Get available models
  socket.on("get-available-models", () => {
    const models = [
      {
        key: "llama-3.3",
        name: "Titan",
        description:
          "Best for logical reasoning, complex problems, and code generation",
        type: "logical",
      },
      {
        key: "llama-4-scout",
        name: "Spark",
        description:
          "Best for natural conversation and human-like interactions",
        type: "conversational",
      },
    ];

    socket.emit("available-models", {
      models,
      currentModel: userModelPreferences.get(socket.userId) || defaultModelKey,
    });
  });

  socket.on("user-typing", (data) => {
    socket.to(data.room).emit("user-typing", {
      userId: socket.userId,
      username: socket.username,
      room: data.room,
    });
  });

  socket.on("user-stopped-typing", (data) => {
    socket.to(data.room).emit("user-stopped-typing", {
      userId: socket.userId,
      username: socket.username,
      room: data.room,
    });
  });

  socket.on("ai-start-typing", (data) => {
    console.log(`🤖 AI typing started for room: ${data.room}`);
    socket.to(data.room).emit("ai-start-typing", {
      room: data.room,
    });
  });

  socket.on("ai-stop-typing", (data) => {
    console.log(`🤖 AI typing stopped for room: ${data.room}`);
    socket.to(data.room).emit("ai-stop-typing", {
      room: data.room,
    });
  });

  // ✅ ENHANCED MESSAGE HANDLER with context management
  socket.on("message", async (data) => {
    try {
      console.log(`📨 Processing message from ${socket.username}:`, {
        room: data.room,
        text: data.text.slice(0, 50),
        skipAI: data.skipAI,
        optimisticId: data.optimisticId,
      });

      // ✅ PARALLEL EXECUTION - DB save and AI response simultaneously
      const promises = [];

      // 1. Save message to database (async)
      promises.push(
        messageService.saveMessage({
          content: data.text,
          type: "TEXT",
          authorId: socket.userId,
          roomId: data.room,
          replyToId: data.replyToId || null,
        })
      );

      // 2. Trigger enhanced AI response if not skipped (async)
      if (!data.skipAI) {
        console.log("🚀 ENHANCED AI TRIGGER - Frontend approved");
        promises.push(handleAIResponse(data.room, data.text, socket.userId));
      } else {
        console.log("🚫 AI response skipped by frontend decision");
      }

      // 3. Wait for database save to complete
      const [savedMessage] = await Promise.all(promises);

      // ✅ Rest of your existing message broadcasting logic remains the same
      const completeMessage = await prisma.message.findUnique({
        where: { id: savedMessage.id },
        include: {
          author: { select: { id: true, username: true } },
          replyTo: {
            include: {
              author: { select: { id: true, username: true } },
            },
          },
        },
      });

      const messageData = {
        id: completeMessage.id,
        user: socket.username,
        userId: socket.userId,
        text: data.text,
        timestamp: completeMessage.createdAt,
        type: "TEXT",
        replyTo: completeMessage.replyTo
          ? {
              id: completeMessage.replyTo.id,
              content: completeMessage.replyTo.content,
              authorId: completeMessage.replyTo.authorId,
              user:
                completeMessage.replyTo.author?.username ||
                (completeMessage.replyTo.type === "AI_RESPONSE"
                  ? "collab"
                  : "Unknown"),
              author: {
                username:
                  completeMessage.replyTo.author?.username ||
                  (completeMessage.replyTo.type === "AI_RESPONSE"
                    ? "collab"
                    : "Unknown"),
              },
              isAI: completeMessage.replyTo.type === "AI_RESPONSE",
            }
          : null,
      };

      socket.to(data.room).emit("message", messageData);
      socket.emit("message-confirmed", {
        optimisticId: data.optimisticId,
        realId: completeMessage.id,
        timestamp: completeMessage.createdAt,
      });

      // ✅ Smart room naming (keep existing logic)
      setImmediate(async () => {
        try {
          const roomMessages = await messageService.getRoomMessages(data.room);
          const nonSystemMessages = roomMessages.filter(
            (msg) => msg.type !== "SYSTEM"
          );
          const currentRoom = await roomService.getRoomById(data.room);

          if (
            currentRoom &&
            (currentRoom.name === "New Chat" ||
              currentRoom.name.includes("New Chat")) &&
            nonSystemMessages.length >= 3 &&
            nonSystemMessages.length <= 6
          ) {
            const smartName = await generateSmartRoomName(
              nonSystemMessages,
              aiProvider
            );
            if (smartName) {
              await prisma.room.update({
                where: { id: data.room },
                data: { name: smartName },
              });

              io.to(data.room).emit("room-name-updated", {
                roomId: data.room,
                newName: smartName,
              });
            }
          }
        } catch (nameError) {
          console.error("❌ Smart naming error:", nameError);
        }
      });
    } catch (error) {
      console.error("❌ Enhanced message handler error:", error);
      if (data.optimisticId) {
        socket.emit("message-error", {
          optimisticId: data.optimisticId,
          error: "Failed to save message",
        });
      }
    }
  });

  // ✅ Handle manual AI streaming request with user context
  socket.on("ai-stream", async (data) => {
    try {
      console.log(`🤖 Manual AI stream request from ${socket.username}`);
      // ✅ Pass user ID for context even in manual requests
      await handleAIResponse(
        data.room,
        data.context || "Help me",
        socket.userId
      );
    } catch (error) {
      console.error("❌ AI Stream Error:", error);
      socket.emit("ai-error", {
        error: "Sorry, I encountered an error. Please try again.",
      });
    }
  });

  // ✅ Update the disconnect handler to clean up AI mode state
  socket.on("disconnect", () => {
    console.log(`❌ User disconnected: ${socket.username} (${socket.id})`);

    // Remove socket from user tracking
    if (userSockets.has(socket.userId)) {
      userSockets.get(socket.userId).delete(socket.id);

      // If user has no more sockets, clean up AI mode state
      if (userSockets.get(socket.userId).size === 0) {
        userSockets.delete(socket.userId);
        // ✅ Clean up AI mode state when user fully disconnects
        userAIModes.delete(socket.userId);
        console.log(`🧹 Cleaned up AI mode state for user ${socket.userId}`);

        // Remove user from room tracking and update count
        if (socket.currentRoom && roomUsers.has(socket.currentRoom)) {
          roomUsers.get(socket.currentRoom).delete(socket.userId);
          const remainingUsers = roomUsers.get(socket.currentRoom).size;

          // Broadcast updated user count
          io.to(socket.currentRoom).emit("room-user-count", {
            count: remainingUsers,
            roomId: socket.currentRoom,
          });

          // Clean up empty rooms
          if (remainingUsers === 0) {
            roomUsers.delete(socket.currentRoom);
          }

          console.log(
            `📊 Room ${socket.currentRoom} now has ${remainingUsers} users`
          );
        }
      } else {
        console.log(
          `👤 User ${socket.username} still has ${
            userSockets.get(socket.userId).size
          } other connections`
        );
      }
    }
  });

  // ✅ Enhanced + Token-Optimized handleAIResponse
  async function handleAIResponse(
    roomId,
    userContext = null,
    requestingUserId = null,
    modelKey = null
  ) {
    const messageId = uuidv4();
    let aiContent = "";
    const maxLength = 5000;

    try {
      io.to(roomId).emit("ai-start-typing", { room: roomId });

      let requestingUser = null;
      if (requestingUserId) {
        requestingUser = await userService.getUserById(requestingUserId);
      }

      const userPreferredModel =
        userModelPreferences.get(requestingUserId) ||
        modelKey ||
        defaultModelKey;

      let currentAIProvider = aiProvider;

      if (currentAIProvider.modelKey !== userPreferredModel) {
        currentAIProvider = new AIProvider(userPreferredModel);
      }

      console.log(
        `🤖 AI request from ${requestingUser?.username} using ${currentAIProvider.modelKey}`
      );

      const contextWindow = currentAIProvider.getContextWindow();
      const recentMessages = await messageService.getRoomMessages(
        roomId,
        1,
        contextWindow + 5
      );

      // 🧠 Context Summary Trigger
      if (contextManager.shouldCreateContextSummary(recentMessages, roomId)) {
        console.log("📝 Creating context summary...");
        await contextManager.createContextSummary(
          roomId,
          recentMessages.slice(0, 12)
        );
        setImmediate(() => contextManager.cleanupOldContexts(roomId));
      }

      const historicalContext = await contextManager.getRelevantContext(
        roomId,
        userContext
      );

      const currentEmotionalContext =
        await contextManager.analyzeEmotionalContext(
          recentMessages.slice(0, 5)
        );

      const currentContext = contextManager.getCurrentContext();

      // 🎯 Token-Optimized Emotional Summary
      const compactEmoTag = currentEmotionalContext
        ? `[emo:${currentAIProvider.modelKey}|${
            currentEmotionalContext.dominantEmotion
          },${currentEmotionalContext.emotionalIntensity},${
            currentEmotionalContext.conversationMood
          },support:${
            currentEmotionalContext.supportNeeded ? "Y" : "N"
          },cues:${currentEmotionalContext.keyEmotionalCues.join("|")}]`
        : "[emo:neutral]";

      const systemPrompt = currentAIProvider.generateSystemPrompt(
        {
          date: currentContext.date,
          time: currentContext.time,
          season: currentContext.season,
          timeOfDay: currentContext.timeOfDay,
          historicalContext,
          emotionalContext: compactEmoTag,
        },
        {
          username: requestingUser?.username,
        }
      );

      const immediateContext = recentMessages
        .filter((msg) => msg.type !== "SYSTEM")
        .slice(0, contextWindow)
        .reverse()
        .map((msg) => {
          const role = msg.type === "AI_RESPONSE" ? "assistant" : "user";
          const username = msg.author?.username || "User";
          const content =
            msg.type === "AI_RESPONSE"
              ? msg.content
              : `${username}: ${msg.content}`;
          return { role, content };
        });

      const messages = [
        { role: "system", content: systemPrompt },
        ...immediateContext,
      ];

      // 🎯 Compact user input
      if (userContext) {
        messages.push({
          role: "user",
          content: userContext.trim(),
        });
      }

      console.log("🤖 Sending to AI:", {
        model: currentAIProvider.modelKey,
        type: currentAIProvider.getModelType(),
        messagesCount: messages.length,
        contextWindow: contextWindow,
      });

      const stream = await currentAIProvider.generateResponse(messages);
      let firstChunkReceived = false;

      for await (const chunk of stream) {
        const content = chunk.choices?.[0]?.delta?.content || "";
        if (content) {
          if (!firstChunkReceived) {
            io.to(roomId).emit("ai-stop-typing", { room: roomId });
            firstChunkReceived = true;
          }

          aiContent += content;
          if (aiContent.length > maxLength) {
            aiContent =
              aiContent.substring(0, maxLength) +
              "... [response limit reached]";
            break;
          }

          io.to(roomId).emit("ai-stream", {
            id: messageId,
            content: aiContent,
            done: false,
            modelUsed: currentAIProvider.modelKey,
          });
        }
      }

      const savedAIMessage = await messageService.saveMessage({
        content: aiContent,
        type: "AI_RESPONSE",
        roomId: roomId,
        authorId: null,
      });

      io.to(roomId).emit("ai-stream", {
        id: messageId,
        content: aiContent,
        done: true,
        savedId: savedAIMessage.id,
        modelUsed: currentAIProvider.modelKey,
      });

      console.log(
        `✅ AI response completed using ${currentAIProvider.modelKey} (${aiContent.length} chars)`
      );
    } catch (error) {
      console.error("❌ AI Error:", error);
      io.to(roomId).emit("ai-stop-typing", { room: roomId });
      io.to(roomId).emit("ai-error", {
        error:
          "I'm having trouble responding right now. Please try again in a moment.",
      });
    }
  }
});

// REST API Routes
app.get("/api/user/rooms", async (req, res) => {
  try {
    // ✅ Read token from cookie instead of Authorization header
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await userService.getUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    console.log(`📋 Getting rooms for user: ${user.username} (${user.id})`);

    const rooms = await roomService.getUserRooms(user.id);

    console.log(`✅ Found ${rooms.length} rooms for user ${user.username}`);

    res.json({
      success: true,
      rooms: rooms,
      count: rooms.length,
    });
  } catch (error) {
    console.error("Get user rooms error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
});

// ✅ DEBUG: Also add this temporary route to check what's in your database
app.get("/debug/rooms", async (req, res) => {
  try {
    const allRooms = await prisma.room.findMany({
      include: {
        creator: {
          select: {
            id: true,
            username: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
        _count: {
          select: {
            messages: true,
            members: true,
          },
        },
      },
    });

    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
      },
    });

    const allMembers = await prisma.roomMember.findMany({
      include: {
        user: {
          select: {
            username: true,
          },
        },
        room: {
          select: {
            name: true,
          },
        },
      },
    });

    res.json({
      success: true,
      debug: "Database contents",
      roomsCount: allRooms.length,
      usersCount: allUsers.length,
      membersCount: allMembers.length,
      rooms: allRooms,
      users: allUsers,
      members: allMembers,
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      stack: error.stack,
    });
  }
});

app.get("/api/rooms/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await roomService.getRoomById(roomId);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    res.json({
      success: true,
      room: {
        id: room.id,
        name: room.name,
        createdAt: room.createdAt,
      },
    });
  } catch (error) {
    console.error("Get room error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

app.get("/api/rooms/:roomId/messages", async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const messages = await messageService.getRoomMessages(
      roomId,
      parseInt(page),
      parseInt(limit)
    );

    const formattedMessages = messages
      .filter((msg) => msg.type !== "SYSTEM") // ✅ No system messages in API
      .map((msg) => ({
        id: msg.id,
        user: msg.author?.username || "AI",
        userId: msg.authorId,
        text: msg.content,
        timestamp: msg.createdAt,
        type: msg.type,
        isAI: msg.type === "AI_RESPONSE",
        isSystem: false, // ✅ No system messages
        replyTo: msg.replyTo
          ? {
              id: msg.replyTo.id,
              content: msg.replyTo.content,
              authorId: msg.replyTo.authorId,
              user:
                msg.replyTo.author?.username ||
                (msg.replyTo.type === "AI_RESPONSE" ? "collab" : null), // <-- Add username or "AI"
              isAI: msg.replyTo.type === "AI_RESPONSE", // <-- Add isAI flag
            }
          : null,
      }));

    res.json({
      success: true,
      messages: formattedMessages,
    });
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

app.post("/api/rooms/create", async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await userService.getUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    const { name = "New Chat" } = req.body;

    // ✅ Generate random room ID
    const roomId = uuidv4();

    // ✅ Create room using existing service
    const room = await roomService.createRoom(
      {
        id: roomId,
        name: name,
        description: "",
        isPrivate: false,
      },
      user.id
    );

    console.log(`✅ Room created via API: ${roomId} for user ${user.username}`);

    res.json({
      success: true,
      roomId: room.id,
      message: "Room created successfully",
      room: {
        id: room.id,
        name: room.name,
        createdAt: room.createdAt,
      },
    });
  } catch (error) {
    console.error("❌ Error creating room:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create room",
      error: error.message,
    });
  }
});

app.post("/api/rooms", async (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await userService.getUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    const { name, description, isPrivate } = req.body;

    // ✅ Always use "New Chat" for user-created rooms (to enable auto-rename)
    // Only use slug generator for auto-created rooms in join-room handler
    const room = await roomService.createRoom(
      {
        name: name || "New Chat", // ✅ Changed from slug to "New Chat"
        description: description || "",
        isPrivate: isPrivate || false,
      },
      user.id
    );

    res.status(201).json({
      success: true,
      message: "Room created successfully",
      room: {
        id: room.id,
        name: room.name,
        description: room.description,
        createdAt: room.createdAt,
        creator: room.creator,
      },
    });
  } catch (error) {
    console.error("Create room error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

app.post("/api/rooms/:roomId/join", async (req, res) => {
  try {
    const { roomId } = req.params;

    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await userService.getUserById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    // Check if room exists
    const room = await roomService.getRoomById(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    // Check if user is already a member
    const existingMember = await prisma.roomMember.findFirst({
      where: {
        userId: user.id,
        roomId: roomId,
      },
    });

    if (existingMember) {
      return res.json({
        success: true,
        message: "Already a member of this room",
        room: {
          id: room.id,
          name: room.name,
          description: room.description,
        },
      });
    }

    // Add user to room
    await prisma.roomMember.create({
      data: {
        userId: user.id,
        roomId: roomId,
        role: "MEMBER",
      },
    });

    res.json({
      success: true,
      message: "Successfully joined the room",
      room: {
        id: room.id,
        name: room.name,
        description: room.description,
      },
    });
  } catch (error) {
    console.error("Join room error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// ✅ Add this debug route to test smart naming manually
app.post("/debug/test-naming/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;

    // Get room messages
    const roomMessages = await messageService.getRoomMessages(roomId);
    const nonSystemMessages = roomMessages.filter(
      (msg) => msg.type !== "SYSTEM"
    );

    console.log("🧪 Testing smart naming for room:", roomId);
    console.log("📝 Non-system messages:", nonSystemMessages.length);

    if (nonSystemMessages.length >= 3) {
      const smartName = await generateSmartRoomName(nonSystemMessages, aiProvider);

      res.json({
        success: true,
        roomId,
        messageCount: nonSystemMessages.length,
        generatedName: smartName,
        messages: nonSystemMessages.map((msg) => ({
          content: msg.content.substring(0, 100),
          type: msg.type,
          author: msg.author?.username || "AI",
        })),
      });
    } else {
      res.json({
        success: false,
        reason: "Not enough messages",
        messageCount: nonSystemMessages.length,
        required: 3,
      });
    }
  } catch (error) {
    res.status(500).json({
      error: error.message,
      stack: error.stack,
    });
  }
});

// Debug route to view conversation contexts
app.get("/debug/context/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;

    const contexts = await prisma.conversationContext.findMany({
      where: { roomId },
      orderBy: { createdAt: "desc" },
    });

    const formattedContexts = contexts.map((ctx) => ({
      id: ctx.id,
      priority: ctx.priority,
      summary: JSON.parse(ctx.summary),
      emotionalContext: ctx.emotionalContext
        ? JSON.parse(ctx.emotionalContext)
        : null,
      topicTags: ctx.topicTags,
      messageCount: ctx.messageCount,
      createdAt: ctx.createdAt,
    }));

    res.json({
      success: true,
      roomId,
      contextCount: contexts.length,
      contexts: formattedContexts,
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
      stack: error.stack,
    });
  }
});

// Test context creation manually
app.post("/debug/create-context/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;
    const messages = await messageService.getRoomMessages(roomId, 1, 15);

    const context = await contextManager.createContextSummary(roomId, messages);

    res.json({
      success: true,
      contextCreated: !!context,
      context: context
        ? {
            id: context.id,
            priority: context.priority,
            summary: JSON.parse(context.summary),
          }
        : null,
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});

// Database connection and server startup
async function startServer() {
  try {
    await connectDatabase();
    console.log("✅ Database connected successfully");

    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`🌐 Frontend URL: http://localhost:5173`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down server...");
  try {
    await disconnectDatabase();
    console.log("✅ Database disconnected");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error during shutdown:", error);
    process.exit(1);
  }
});

startServer();
