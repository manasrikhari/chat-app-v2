const { prisma } = require("./database");

function generateSimpleRoomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase(); // e.g., "ABC123"
}

class RoomService {
  // ✅ FIXED: Create new room (handle both API and socket creation)
  async createRoom(roomData, creatorId) {
    const { name, description, isPrivate = false, id } = roomData;

    // Use provided ID or generate new one
    let roomId = id;
    if (!roomId) {
      let attempts = 0;
      do {
        roomId = generateSimpleRoomId();
        attempts++;
        // Check if this ID already exists
        const existing = await prisma.room.findUnique({
          where: { id: roomId },
        });
        if (!existing) break;
      } while (attempts < 10);

      if (attempts >= 10) {
        throw new Error("Could not generate unique room ID");
      }
    }

    const room = await prisma.room.create({
      data: {
        id: roomId,
        name,
        description,
        isPrivate,
        creatorId,
        members: {
          create: {
            userId: creatorId,
            role: "OWNER",
          },
        },
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true,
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

    return room;
  }

  // Get room by ID - ✅ Handle case when room doesn't exist
  // Update the getRoomById method:

  // Get room by ID - ✅ Handle case when room doesn't exist
  async getRoomById(roomId, userId = null) {
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
        },
        messages: {
          take: 100,
          where: {
            type: {
              not: "SYSTEM", // ✅ Exclude system messages from room history
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          include: {
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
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

    // ✅ Return null if room doesn't exist (don't throw error here)
    if (!room) {
      return null;
    }

    if (room.isPrivate && userId) {
      const isMember = room.members.some((member) => member.userId === userId);
      if (!isMember) {
        throw new Error("Access denied to private room");
      }
    }

    // Format messages for frontend - ✅ No system messages in history
    room.messages = room.messages.reverse().map((msg) => ({
      id: msg.id,
      user:
        msg.type === "AI_RESPONSE" ? "AI" : msg.author?.username || "Unknown",
      userId: msg.authorId,
      text: msg.content,
      timestamp: msg.createdAt,
      type: msg.type,
      isSystem: false, // ✅ No system messages in history
      isAI: msg.type === "AI_RESPONSE",
      author: msg.author,
    }));

    return room;
  }

  // Join room
  async joinRoom(roomId, userId) {
    const existingMember = await prisma.roomMember.findUnique({
      where: {
        userId_roomId: {
          userId,
          roomId,
        },
      },
    });

    if (existingMember) {
      return { message: "Already a member" };
    }

    const roomMember = await prisma.roomMember.create({
      data: {
        userId,
        roomId,
        role: "MEMBER",
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });

    return roomMember;
  }

  // Get user's rooms
  async getUserRooms(userId) {
    const userRooms = await prisma.roomMember.findMany({
      where: { userId },
      include: {
        room: {
          include: {
            creator: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                messages: true,
                members: true,
              },
            },
          },
        },
      },
      orderBy: {
        joinedAt: "desc",
      },
    });

    return userRooms.map((userRoom) => ({
      ...userRoom.room,
      userRole: userRoom.role,
      joinedAt: userRoom.joinedAt,
    }));
  }
}

module.exports = new RoomService();
