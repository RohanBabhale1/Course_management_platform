/**
 * routes/courseRoutes.js
 * Course CRUD. Teacher-protected where needed.
 */

const express = require("express");
const { isAuthenticated, isTeacher } = require("../middleware/authMiddleware");
const {
  getAllCourses,
  getMyCourses,
  getCourseStudents,
  createCourse,
  updateCourse,
  deleteCourse,
  removeStudent,
} = require("../controllers/courseController");

const router = express.Router();
for (const key of ["id", "courseId", "studentId"]) router.param(key, require("../middleware/requestSafety").validateId);

// Public (but must be logged in)
router.get("/courses", isAuthenticated, getAllCourses);

// Teacher only
router.get("/courses/my", isTeacher, getMyCourses);
router.get("/courses/:id/students", isTeacher, getCourseStudents);
router.post("/courses", isTeacher, createCourse);
router.put("/courses/:id", isTeacher, updateCourse);
router.delete("/courses/:id", isTeacher, deleteCourse);
router.delete("/courses/:id/students/:studentId", isTeacher, removeStudent);

module.exports = router;
