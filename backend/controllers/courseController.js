const mongoose = require("mongoose");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const AuditLog = require("../models/AuditLog");
const route = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
const ownerFilter = req => req.user.role === "admin" ? {} : { teacherId: req.user._id };
const courseFilter = req => ({ _id: req.params.id, ...ownerFilter(req) });
function courseInput(req, res) {
  const { title, description } = req.body;
  if (typeof title !== "string" || typeof description !== "string" || !title.trim() || !description.trim() || title.length > 120 || description.length > 500) {
    res.status(400).json({ message: "Provide a title (1-120 characters) and description (1-500 characters)." }); return null;
  }
  return { title: title.trim(), description: description.trim() };
}
async function coursesWithCounts(filter) {
  const courses = await Course.find(filter).sort({ createdAt: -1 }).lean();
  const counts = await Enrollment.aggregate([
    { $match: { courseId: { $in: courses.map(course => course._id) } } },
    { $group: { _id: "$courseId", count: { $sum: 1 } } },
  ]);
  const byId = new Map(counts.map(row => [String(row._id), row.count]));
  return courses.map(course => ({ ...course, studentCount: byId.get(String(course._id)) || 0 }));
}
async function audit(req, action, target, session) {
  if (req.user.role === "admin") await AuditLog.create([{ actor: req.user._id, action, target }], { session });
}
const getAllCourses = route(async (req, res) => res.json(await coursesWithCounts({})));
const getMyCourses = route(async (req, res) => res.json(await coursesWithCounts(ownerFilter(req))));
const getCourseStudents = route(async (req, res) => {
  if (!await Course.exists(courseFilter(req))) return res.status(404).json({ message: "Course not found." });
  const enrollments = await Enrollment.find({ courseId: req.params.id }).populate("studentId", "name email photo");
  res.json(enrollments.map(row => row.studentId).filter(Boolean));
});
const createCourse = route(async (req, res) => {
  const input = courseInput(req, res); if (!input) return;
  let course;
  await mongoose.connection.transaction(async session => {
    [course] = await Course.create([{ ...input, teacherId: req.user._id, teacherName: req.user.name }], { session });
    await audit(req, "course.create", course._id, session);
  });
  res.status(201).json({ success: true, course });
});
const updateCourse = route(async (req, res) => {
  const input = courseInput(req, res); if (!input) return;
  let course;
  await mongoose.connection.transaction(async session => {
    course = await Course.findOneAndUpdate(courseFilter(req), input, { returnDocument: "after", runValidators: true, session });
    if (course) await audit(req, "course.update", course._id, session);
  });
  if (!course) return res.status(404).json({ message: "Course not found." });
  res.json({ success: true, course });
});
const deleteCourse = route(async (req, res) => {
  let course;
  await mongoose.connection.transaction(async session => {
    course = await Course.findOneAndDelete(courseFilter(req), { session });
    if (course) {
      await Enrollment.deleteMany({ courseId: course._id }, { session });
      await audit(req, "course.delete", course._id, session);
    }
  });
  if (!course) return res.status(404).json({ message: "Course not found." });
  res.json({ success: true });
});
const removeStudent = route(async (req, res) => {
  let found = false, removed;
  await mongoose.connection.transaction(async session => {
    found = await Course.exists(courseFilter(req)).session(session);
    if (!found) return;
    removed = await Enrollment.findOneAndDelete({ courseId: req.params.id, studentId: req.params.studentId }, { session });
    if (removed) await audit(req, "enrollment.remove", removed._id, session);
  });
  if (!found || !removed) return res.status(404).json({ message: "Course or enrollment not found." });
  res.json({ success: true });
});
module.exports = { getAllCourses, getMyCourses, getCourseStudents, createCourse, updateCourse, deleteCourse, removeStudent };
