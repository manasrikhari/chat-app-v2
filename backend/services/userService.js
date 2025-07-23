const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { prisma } = require("./database");
const { JWT_SECRET } = require("../config/jwt");

class UserService {


  // ✅ ADD: Get user by email function (missing)
  async getUserByEmail(email) {
    try {
      // Add token validation here if this function uses JWT
      console.log("🔍 Looking for user with email:", email);

      const user = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          username: true,
          email: true,
        },
      });

      if (!user) {
        console.log("❌ User not found:", email);
        return null;
      }

      console.log("✅ User found:", user.username);
      return user;
    } catch (error) {
      console.error("❌ Error in getUserByEmail:", error);
      throw new Error(`Failed to get user: ${error.message}`);
    }
  }
  
  // Get user by ID
  async getUserById(userId) {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
        createdAt: true,
      },
    });
  }

  // Generate JWT token
  generateToken(user) {
    return jwt.sign(
      {
        userId: user.id,
        username: user.username,
        email: user.email,
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
  }

  // Verify JWT token
  async verifyToken(token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          username: true,
          email: true,
          avatar: true,
          createdAt: true,
        },
      });

      if (!user) {
        throw new Error("User not found");
      }

      return user;
    } catch (error) {
      throw new Error("Invalid token");
    }
  }

  // Create new user from Google profile
  async createUserFromGoogle(userData) {
    const { username, email, googleId, avatar } = userData;

    // If a user with this email already exists, just update googleId/avatar
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      return this.updateUserGoogleId(existingUser.id, googleId, avatar);
    }

    // Otherwise create a new user record
    const user = await prisma.user.create({
      data: { username, email, googleId, avatar },
      select: {
        id: true,
        username: true,
        email: true,
        googleId: true,
        avatar: true,
        createdAt: true,
      },
    });
    return user;
  }

  // Update only the googleId (and optionally avatar) on an existing user
  async updateUserGoogleId(userId, googleId, avatar) {
    return await prisma.user.update({
      where: { id: userId },
      data: { googleId, avatar },
      select: {
        id: true,
        username: true,
        email: true,
        googleId: true,
        avatar: true,
        createdAt: true,
      },
    });
  }
}

module.exports = new UserService();
