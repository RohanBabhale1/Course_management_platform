/**
 * models/Enrollment.js
 * Represents a student enrolled in a course.
 * Compound unique index prevents duplicate enrollments.
 */

const mongoose = require("mongoose");

const EnrollmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
  },
  { timestamps: true },
);

// Prevent a student from enrolling twice in the same course
EnrollmentSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

EnrollmentSchema.index({ courseId: 1 });

module.exports = mongoose.model("Enrollment", EnrollmentSchema);
