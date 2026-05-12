/**
 * server.js
 * Express entry point. Mounts all middleware, sessions, passport, routes.
 */

require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const passport = require("passport");
const path = require("path");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const courseRoutes = require("./routes/courseRoutes");
const enrollRoutes = require("./routes/enrollRoutes");

require("./config/passport");

const app = express();
const PORT = process.env.PORT || 3000;

// ── MongoDB ───────────────────────────────────────────────
connectDB();

// ── Core Middleware ───────────────────────────────────────
app.use(
  cors({
    origin: process.env.BASE_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Session ───────────────────────────────────────────────
app.use(
  session({
    secret: process.env.SESSION_SECRET || "fallback_secret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      ttl: 14 * 24 * 60 * 60,
    }),
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 14 * 24 * 60 * 60 * 1000,
    },
  }),
);

// ── Passport ──────────────────────────────────────────────
app.use(passport.initialize());
app.use(passport.session());

// ── API Routes ────────────────────────────────────────────
app.use("/auth", authRoutes);
app.use("/api", courseRoutes);
app.use("/api", enrollRoutes);

// ── Serve Frontend ────────────────────────────────────────
app.use(express.static(path.join(__dirname, "../frontend")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/login.html"));
});

// Catch-all for SPA-style navigation
app.get("*.html", (req, res) => {
  const file = path.basename(req.path);
  res.sendFile(path.join(__dirname, "../frontend", file), (err) => {
    if (err) res.sendFile(path.join(__dirname, "../frontend/login.html"));
  });
});

// ── Start ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});

module.exports = app;
