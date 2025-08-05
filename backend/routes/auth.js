const express = require("express");
const passport = require("passport"); // ← add
const jwt = require("jsonwebtoken"); // ← add
const { JWT_SECRET } = require("../config/jwt"); // ← add
const userService = require("../services/userService");
const router = express.Router();

// ——— Google OAuth endpoints ———
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "/auth/error",
  }),
  (req, res) => {
    // successful auth → issue JWT
    const token = jwt.sign({ userId: req.user.id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    const frontendURL =
      process.env.NODE_ENV === "production"
        ? process.env.FRONTEND_URL
        : "http://localhost:5173";

    // ↓ set it as an HttpOnly cookie ↓
    res
      .cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // ✅ HTTPS only in production
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", // ✅ Environment-based
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      })
      .redirect(`${frontendURL}/auth/success`); // no token in URL
  }
);

// ——— Verify session via HttpOnly cookie ———
router.get("/verify", async (req, res) => {
  console.log("🔍 /auth/verify cookies:", req.cookies);
  try {
    const token = req.cookies.token;
    if (!token) {
      console.log("❌ No token cookie present");
      return res.status(401).json({ error: "Not authenticated" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    console.log("✅ Token decoded:", decoded);

    // Fetch the actual user record
    const user = await userService.getUserById(decoded.userId);
    if (!user) {
      console.log("❌ User not found for ID:", decoded.userId);
      return res.status(401).json({ error: "User not found" });
    }

    // Return the user object
    return res.json({ user });
  } catch (err) {
    console.error("❌ /auth/verify error:", err.message);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
});

// (optional) error handler
router.get("/error", (req, res) => {
  res.status(401).json({ error: "Google authentication failed" });
});

// ——— Optional: clear cookie on logout ———
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  res.json({ success: true });
});

module.exports = router;
