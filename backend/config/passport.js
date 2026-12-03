const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");
const { isOwner } = require("./admin");

async function verifyGoogle(accessToken, refreshToken, profile, done) {
  try {
    const email = profile.emails?.[0]?.value?.trim().toLowerCase();
    const verified = profile._json?.email_verified === true || profile._json?.verified_email === true || profile.emails?.[0]?.verified === true;
    if (!email || !verified) return done(null, false, { message: "A verified Google email is required." });
    let user = await User.findOne({ $or: [{ googleId: profile.id }, { email }] });
    if (user?.deletedAt || user?.isDemo) return done(null, false, { message: "Account unavailable." });
    if (user && user.googleId !== profile.id) return done(null, false, { message: "Account identity mismatch." });
    if (!user) user = new User({ googleId: profile.id, email });
    user.name = profile.displayName || email;
    user.photo = profile.photos?.[0]?.value || "";
    if (isOwner({ email })) user.role = "admin";
    // Old self-assigned teachers must go through the approval process too.
    if (user.role === "teacher" && user.teacherApplication?.status !== "approved") user.role = "student";
    await user.save();
    done(null, user);
  } catch (err) { done(err); }
}
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: `${process.env.BASE_URL}/auth/google/callback`,
  state: true,
}, verifyGoogle));
passport.serializeUser((user, done) => done(null, user._id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findOne({ _id: id, deletedAt: null });
    done(null, user && !user.isDemo ? user : false);
  } catch (err) { done(err); }
});
module.exports = { verifyGoogle };
