/**
 * routes/enrollRoutes.js
 * Student enrollment routes.
 */

const express = require("express");
const { isStudent } = require("../middleware/authMiddleware");
const {
  getMyEnrollments,
  enrollCourse,
  unenrollCourse,
} = require("../controllers/enrollController");

const router = express.Router();

router.get("/enroll/my", isStudent, getMyEnrollments);
router.post("/enroll/:courseId", isStudent, enrollCourse);
router.delete("/enroll/:courseId", isStudent, unenrollCourse);

module.exports = router;
