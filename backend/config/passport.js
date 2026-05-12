/**
 * config/passport.js
 * Google OAuth 2.0 strategy.
 * Creates user on first login, does NOT set role here.
 */

const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.BASE_URL}/auth/google/callback`,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          // First login — create user WITHOUT role
          user = await User.create({
            googleId: profile.id,
            email: profile.emails[0]?.value,
            name: profile.displayName,
            photo: profile.photos[0]?.value,
            role: null, // role set separately on /api/role
          });
          console.log(`✅ New user: ${user.name} (${user.email})`);
        } else {
          // Update photo/name in case they changed on Google
          user.photo = profile.photos[0]?.value || user.photo;
          user.name = profile.displayName || user.name;
          await user.save();
        }

        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    },
  ),
);

passport.serializeUser((user, done) => done(null, user._id));

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});
