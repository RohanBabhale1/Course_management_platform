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
for (const key of ["id", "courseId", "studentId"]) router.param(key, require("../middleware/requestSafety").validateId);

router.get("/enroll/my", isStudent, getMyEnrollments);
router.post("/enroll/:courseId", isStudent, enrollCourse);
router.delete("/enroll/:courseId", isStudent, unenrollCourse);

module.exports = router;
