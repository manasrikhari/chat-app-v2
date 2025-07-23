const { prisma } = require("./database");

class MessageService {
  // Save message to database
  async saveMessage(messageData) {
    const {
      content,
      type = "TEXT",
      authorId = null,
      roomId,
      replyToId = null,
    } = messageData;

    console.log(
      `💾 Saving message: type="${type}", content="${content.substring(
        0,
        50
      )}...", authorId=${authorId}`
    );

    const message = await prisma.message.create({
      data: {
        content,
        type,
        authorId,
        roomId,
        replyToId,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        replyTo: {
          select: {
            id: true,
            content: true,
            authorId: true,
            author: {
              // Include the author of the replied-to message
              select: {
                username: true,
              },
            },
          },
        },
      },
    });

    console.log(
      `✅ Message saved with ID: ${message.id}, type: ${message.type},  replyToId: ${replyToId}`
    );
    return message;
  }

  // Get room messages with pagination
  async getRoomMessages(roomId, page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const messages = await prisma.message.findMany({
      where: { roomId },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        replyTo: {
          // ✅ Include replied-to message snippet
          select: {
            id: true,
            content: true,
            authorId: true,
            author: { select: { username: true } },
            type: true, // <-- Add this to check if AI
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    });

    return messages.reverse(); // Return oldest first
  }

  // Get message statistics
  async getMessageStats(roomId) {
    const totalMessages = await prisma.message.count({
      where: { roomId },
    });

    const aiMessages = await prisma.message.count({
      where: {
        roomId,
        type: "AI_RESPONSE",
      },
    });

    return {
      totalMessages,
      aiMessages,
      userMessages: totalMessages - aiMessages,
    };
  }
}

module.exports = new MessageService();
