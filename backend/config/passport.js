const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const userService = require("../services/userService");

const callbackURL =
  process.env.NODE_ENV === "production"
    ? `${process.env.BACKEND_URL}/auth/google/callback`
    : "http://localhost:3000/auth/google/callback";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: callbackURL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        console.log("🔍 Google OAuth Profile:", profile.emails[0].value);

        // Check if user already exists with this email
        let user = await userService.getUserByEmail(profile.emails[0].value);

        if (user) {
          // Update user with Google ID if they don't have one
          if (!user.googleId) {
            user = await userService.updateUserGoogleId(user.id, profile.id);
          }
          console.log("✅ Existing user found:", user.username);
          return done(null, user);
        }

        // Create new user from Google profile
        const newUserData = {
          username:
            profile.displayName || profile.emails[0].value.split("@")[0],
          email: profile.emails[0].value,
          googleId: profile.id,
          avatar: profile.photos[0]?.value || null,
        };

        user = await userService.createUserFromGoogle(newUserData);
        console.log("✅ New Google user created:", user.username);

        return done(null, user);
      } catch (error) {
        console.error("❌ Google OAuth Error:", error);
        return done(error, null);
      }
    }
  )
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await userService.getUserById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;
