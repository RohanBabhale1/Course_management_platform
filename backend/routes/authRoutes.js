const express = require("express");
const passport = require("passport");
const { getUser, logout, setRole } = require("../controllers/authController");
const { isAuthenticated } = require("../middleware/authMiddleware");

const router = express.Router();

// Initiate Google OAuth
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] }),
);

// Google OAuth callback
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/login.html?error=auth_failed",
  }),
  (req, res) => {
    // Route based on role
    if (req.user.role === "admin") return res.redirect("/admin.html");
    if (req.user.role === "student" && ["pending", "rejected"].includes(req.user.teacherApplication?.status)) return res.redirect("/teacher-application.html");
    if (!req.user.role) return res.redirect("/role-select.html");
    if (req.user.role === "student")
      return res.redirect("/student-dashboard.html");
    if (req.user.role === "teacher")
      return res.redirect("/teacher-dashboard.html");
    res.redirect("/login.html");
  },
);

// Get current user
router.get("/user", getUser);

// Logout
router.post("/logout", logout);

// Set role (first-time, protected)
router.post("/role", isAuthenticated, setRole);

module.exports = router;
