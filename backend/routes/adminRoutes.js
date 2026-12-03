const router = require("express").Router();
const mongoose = require("mongoose");
const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const AuditLog = require("../models/AuditLog");
const { isAdmin } = require("../middleware/authMiddleware");
const { isOwner } = require("../config/admin");
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
router.use(isAdmin);
for (const key of ["id", "courseId", "studentId"]) router.param(key, require("../middleware/requestSafety").validateId);
router.get("/users", asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const filter = { deletedAt: null };
  if (req.query.status === "pending") filter["teacherApplication.status"] = "pending";
  const [users, total] = await Promise.all([
    User.find(filter).select("name email role teacherApplication createdAt isDemo").sort({ createdAt: -1 }).skip((page - 1) * 50).limit(50).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ users, total, page });
}));
router.get("/audit", asyncRoute(async (req, res) => res.json(await AuditLog.find().sort({ createdAt: -1 }).limit(100).populate("actor", "name email").lean())));
router.patch("/users/:id/teacher", asyncRoute(async (req, res) => {
  const { decision, note } = req.body;
  if (!["approve", "reject", "revoke"].includes(decision) || typeof note !== "string" || !note.trim() || note.length > 1000)
    return res.status(400).json({ message: "Choose a decision and provide a review note (1-1000 characters)." });
  let result;
  await mongoose.connection.transaction(async session => {
    const user = await User.findOne({ _id: req.params.id, deletedAt: null }).session(session);
    if (!user) { result = [404, { message: "User not found." }]; return; }
    if (user.role === "admin" || isOwner(user)) { result = [403, { message: "Administrator access is protected." }]; return; }
    const expected = decision === "revoke" ? "approved" : "pending";
    if (user.teacherApplication?.status !== expected) { result = [409, { message: "Application status changed. Refresh and try again." }]; return; }
    user.role = decision === "approve" ? "teacher" : "student";
    user.teacherApplication.status = decision === "approve" ? "approved" : "rejected";
    user.teacherApplication.reviewNote = note.trim();
    user.teacherApplication.reviewedAt = new Date();
    user.teacherApplication.reviewedBy = req.user._id;
    await user.save({ session });
    await AuditLog.create([{ actor: req.user._id, action: `teacher.${decision}`, target: user._id, note: note.trim() }], { session });
    result = [200, { success: true }];
  });
  res.status(result[0]).json(result[1]);
}));
router.delete("/users/:id", asyncRoute(async (req, res) => {
  let result;
  await mongoose.connection.transaction(async session => {
    const user = await User.findOne({ _id: req.params.id, deletedAt: null }).session(session);
    if (!user) { result = [404, { message: "User not found." }]; return; }
    if (user.role === "admin" || isOwner(user) || user._id.equals(req.user._id)) { result = [403, { message: "Administrator accounts cannot be deleted." }]; return; }
    const courses = await Course.find({ teacherId: user._id }).select("_id").session(session);
    await Enrollment.deleteMany({ $or: [{ studentId: user._id }, { courseId: { $in: courses.map(c => c._id) } }] }, { session });
    await Course.deleteMany({ teacherId: user._id }, { session });
    // Retain identity to prevent deleted accounts from signing up again.
    user.deletedAt = new Date();
    user.name = "Deleted user";
    user.photo = "";
    user.role = null;
    user.teacherApplication = { status: "none" };
    await user.save({ session });
    await AuditLog.create([{ actor: req.user._id, action: "user.delete", target: user._id }], { session });
    result = [200, { success: true }];
  });
  res.status(result[0]).json(result[1]);
}));
module.exports = router;
