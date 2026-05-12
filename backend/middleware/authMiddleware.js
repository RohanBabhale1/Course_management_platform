/**
 * middleware/authMiddleware.js
 * Route guards for authentication and role checking.
 */

// Must be logged in
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  return res
    .status(401)
    .json({ success: false, message: "Unauthorized. Please log in." });
};

// Must be a teacher
const isTeacher = (req, res, next) => {
  if (
    req.isAuthenticated &&
    req.isAuthenticated() &&
    req.user.role === "teacher"
  )
    return next();
  return res
    .status(403)
    .json({ success: false, message: "Access denied. Teachers only." });
};

// Must be a student
const isStudent = (req, res, next) => {
  if (
    req.isAuthenticated &&
    req.isAuthenticated() &&
    req.user.role === "student"
  )
    return next();
  return res
    .status(403)
    .json({ success: false, message: "Access denied. Students only." });
};

module.exports = { isAuthenticated, isTeacher, isStudent };
