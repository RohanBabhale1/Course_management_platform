/**
 * controllers/enrollController.js
 * Student enrollment operations.
 */

const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");

// GET /api/enroll/my — Get all courses this student is enrolled in
const getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user._id })
      .populate("courseId")
      .sort({ createdAt: -1 });

    const courses = enrollments
      .filter((e) => e.courseId) // guard against deleted courses
      .map((e) => e.courseId);

    res.json(courses);
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error fetching enrollments" });
  }
};

// POST /api/enroll/:courseId — Enroll in a course
const enrollCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Check course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    // Check not already enrolled
    const existing = await Enrollment.findOne({
      studentId: req.user._id,
      courseId,
    });
    if (existing) {
      return res
        .status(400)
        .json({ success: false, message: "Already enrolled in this course" });
    }

    await Enrollment.create({ studentId: req.user._id, courseId });

    res.status(201).json({ success: true, message: "Enrolled successfully" });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "Already enrolled in this course" });
    }
    res.status(500).json({ success: false, message: "Server error enrolling" });
  }
};

// DELETE /api/enroll/:courseId — Unenroll from a course
const unenrollCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const enrollment = await Enrollment.findOneAndDelete({
      studentId: req.user._id,
      courseId,
    });

    if (!enrollment) {
      return res
        .status(404)
        .json({ success: false, message: "Enrollment not found" });
    }

    res.json({ success: true, message: "Unenrolled successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error unenrolling" });
  }
};

module.exports = { getMyEnrollments, enrollCourse, unenrollCourse };
