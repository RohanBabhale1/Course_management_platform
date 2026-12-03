require("dotenv").config({ path: require("path").join(__dirname, "..", ".env"), quiet: true });
const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const passport = require("passport");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { sameOrigin, errorHandler } = require("./middleware/requestSafety");

function validateConfig() {
  for (const key of ["MONGODB_URI", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SESSION_SECRET", "BASE_URL"])
    if (!process.env[key]) throw new Error(`Missing configuration: ${key}`);
  if (process.env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  const url = new URL(process.env.BASE_URL);
  if (!["http:", "https:"].includes(url.protocol) || url.origin !== process.env.BASE_URL) throw new Error("BASE_URL must be an HTTP(S) origin without a trailing slash.");
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new Error("Production requires HTTPS BASE_URL.");
}
function createApp(store) {
  require("./config/passport");
  const app = express();
  app.disable("x-powered-by");
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("X-Frame-Options", "DENY");
    res.set("Referrer-Policy", "strict-origin-when-cross-origin");
    if (req.path.startsWith("/api") || req.path.startsWith("/auth")) res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "32kb" }));
  app.use(sameOrigin);
  app.use(session({
    secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false, store,
    cookie: { secure: process.env.NODE_ENV === "production", httpOnly: true, sameSite: "lax", maxAge: 14 * 24 * 60 * 60 * 1000 },
  }));
  app.use(passport.initialize());
  app.use(passport.session());
  app.get("/health", (req, res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ ready: mongoose.connection.readyState === 1 }));
  app.use("/auth", require("./routes/authRoutes"));
  app.use("/api/admin", require("./routes/adminRoutes"));
  app.use("/api", require("./routes/teacherApplicationRoutes"));
  app.use("/api", require("./routes/courseRoutes"));
  app.use("/api", require("./routes/enrollRoutes"));
  app.get("/teacher-application.html", (req, res, next) => {
    if (!req.user) return res.redirect("/login.html");
    if (req.user.role === "student" && !["pending", "rejected"].includes(req.user.teacherApplication?.status))
      return res.redirect("/student-dashboard.html");
    next();
  });
  app.use(express.static(path.join(__dirname, "../frontend")));
  app.get("/", (req, res) => res.sendFile(path.join(__dirname, "../frontend/login.html")));
  app.use((req, res) => res.status(404).json({ message: "Not found." }));
  app.use(errorHandler);
  return app;
}
async function start() {
  validateConfig();
  await connectDB();
  // Migrate old self-assigned teachers without granting them approval.
  await require("./models/User").updateMany({ role: "teacher", "teacherApplication.status": { $ne: "approved" } }, { $set: { role: "student" } });
  const store = MongoStore.create({ client: mongoose.connection.getClient(), ttl: 14 * 24 * 60 * 60 });
  store.on("error", err => console.error("Session store error:", err.name));
  const app = createApp(store);
  const server = app.listen(process.env.PORT || 3000, () => console.log(`Server running at ${process.env.BASE_URL}`));
  server.on("error", async err => { console.error("Server failed:", err.code); await mongoose.disconnect(); process.exitCode = 1; });
  const shutdown = () => server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  return server;
}
if (require.main === module) start().catch(async err => {
  // Never log credentials or connection strings from database errors.
  console.error("Startup failed:", err.name, /Missing configuration|SESSION_SECRET|BASE_URL/.test(err.message) ? err.message : "Check database connectivity and environment configuration.");
  await mongoose.disconnect();
  process.exitCode = 1;
});
module.exports = { createApp, start, validateConfig };
