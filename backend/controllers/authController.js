/**
 * controllers/authController.js
 * Returns current user, handles logout, and role assignment.
 */

const User = require("../models/User");

// GET /auth/user — Return current session user
const getUser = (req, res) => {
  if (!req.user) {
    return res
      .status(401)
      .json({ success: false, message: "Not authenticated" });
  }
  res.json(req.user);
};

// GET /auth/logout — Destroy session and redirect
const logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.redirect("/login.html");
    });
  });
};

// POST /auth/role — Set role for first-time users
const setRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!["student", "teacher"].includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role" });
    }

    if (req.user.role) {
      return res
        .status(400)
        .json({ success: false, message: "Role already set" });
    }

    await User.findByIdAndUpdate(req.user._id, { role });
    req.user.role = role; // ← this is the critical line that was missing

    res.json({ success: true, role });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error setting role" });
  }
};

module.exports = { getUser, logout, setRole };
