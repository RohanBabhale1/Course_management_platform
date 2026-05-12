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
    photo: { type: String, default: "" },
    role: { type: String, enum: ["student", "teacher", null], default: null },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", UserSchema);
