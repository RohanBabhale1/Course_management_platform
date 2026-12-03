/**
 * models/User.js
 * User schema. Role is null until first-time role selection.
 */

const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, required: true, trim: true },
    deletedAt: { type: Date, default: null },
    isDemo: { type: Boolean, default: false },
    teacherApplication: {
      status: { type: String, enum: ["none", "pending", "approved", "rejected"], default: "none" },
      institution: { type: String, maxlength: 200 },
      qualifications: { type: String, maxlength: 2000 },
      evidenceUrl: { type: String, maxlength: 500 },
      submittedAt: Date,
      reviewedAt: Date,
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reviewNote: { type: String, maxlength: 1000 },
    },
    photo: { type: String, default: "" },
    role: { type: String, enum: ["student", "teacher", "admin", null], default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", UserSchema);
