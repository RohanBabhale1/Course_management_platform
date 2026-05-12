/**
 * controllers/courseController.js
 * CRUD for courses. Teachers manage their own courses.
 * studentCount is returned by aggregating enrollments.
 */

const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const User = require("../models/User");

// GET /api/courses — All courses (with student count)
const getAllCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 }).lean();

    // Attach student count to each course
    const withCounts = await Promise.all(
      courses.map(async (course) => {
        const count = await Enrollment.countDocuments({ courseId: course._id });
        return { ...course, studentCount: count };
      }),
    );

    res.json(withCounts);
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error fetching courses" });
  }
};

const removeStudent = async (req, res) => {
  try {
    // Verify course belongs to this teacher
    const course = await Course.findOne({
      _id: req.params.id,
      teacherId: req.user._id,
    });
    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    const deleted = await Enrollment.findOneAndDelete({
      courseId: req.params.id,
      studentId: req.params.studentId,
    });

    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Enrollment not found" });
    }

    res.json({ success: true, message: "Student removed successfully" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error removing student" });
  }
};

// GET /api/courses/my — Teacher's own courses
const getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({ teacherId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const withCounts = await Promise.all(
      courses.map(async (course) => {
        const count = await Enrollment.countDocuments({ courseId: course._id });
        return { ...course, studentCount: count };
      }),
    );

    res.json(withCounts);
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/courses/:id/students — Students enrolled in a course
const getCourseStudents = async (req, res) => {
  try {
    // Verify course belongs to this teacher
    const course = await Course.findOne({
      _id: req.params.id,
      teacherId: req.user._id,
    });
    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    const enrollments = await Enrollment.find({
      courseId: req.params.id,
    }).populate("studentId", "name email photo");
    const students = enrollments.map((e) => e.studentId);

    res.json(students);
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error fetching students" });
  }
};

// POST /api/courses — Create course (teacher only)
const createCourse = async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !description) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Title and description are required",
        });
    }

    const course = await Course.create({
      title: title.trim(),
      description: description.trim(),
      teacherId: req.user._id,
      teacherName: req.user.name,
    });

    res.status(201).json({ success: true, course });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'You already have a course with this title' });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    res
      .status(500)
      .json({ success: false, message: "Server error creating course" });
  }
};

// PUT /api/courses/:id — Update course (teacher owner only)
const updateCourse = async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !description) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Title and description are required",
        });
    }

    const course = await Course.findOneAndUpdate(
      { _id: req.params.id, teacherId: req.user._id },
      { title: title.trim(), description: description.trim() },
      { new: true, runValidators: true },
    );

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    res.json({ success: true, course });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error updating course" });
  }
};

// DELETE /api/courses/:id — Delete course and all its enrollments
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({
      _id: req.params.id,
      teacherId: req.user._id,
    });

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: "Course not found" });
    }

    // Clean up enrollments for this course
    await Enrollment.deleteMany({ courseId: req.params.id });

    res.json({ success: true, message: "Course and enrollments deleted" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error deleting course" });
  }
};

module.exports = {
  getAllCourses,
  getMyCourses,
  getCourseStudents,
  createCourse,
  updateCourse,
  deleteCourse,
  removeStudent,
};
