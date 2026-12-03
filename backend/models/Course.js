/**
 * models/Course.js
 * Course schema. Owned by a teacher.
 * teacherName is denormalized for fast display.
 */

const mongoose = require("mongoose");

const CourseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [120, "Title max 120 chars"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [500, "Description max 500 chars"],
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    teacherName: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true },
);

CourseSchema.index({ teacherId: 1 });

module.exports = mongoose.model("Course", CourseSchema);
