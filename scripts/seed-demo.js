require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const User = require("../backend/models/User");
const Course = require("../backend/models/Course");
const Enrollment = require("../backend/models/Enrollment");
async function seedDemo() {
  const users = [];
  const people = [
    ["Asha Demo", "teacher"], ["Vikram Demo", "teacher"],
    ["Neha Demo", "student"], ["Arjun Demo", "student"], ["Sara Demo", "student"], ["Priya Demo", "pending"],
  ];
  await mongoose.connection.transaction(async session => {
    users.length = 0;
    for (const [index, [name, role]] of people.entries()) {
      const googleId = `demo:mycourses:v1:${index}`;
      const application = role === "teacher" || role === "pending" ? {
        status: role === "teacher" ? "approved" : "pending",
        institution: "Demo Learning Institute (fictional)",
        qualifications: "Fictional demo record for testing the teacher application workflow. Not a real qualification.",
        evidenceUrl: "https://example.com/demo-teacher", submittedAt: new Date(),
        ...(role === "teacher" ? { reviewedAt: new Date(), reviewNote: "Approved demo fixture, not a real verified teacher." } : {}),
      } : { status: "none" };
      const user = await User.findOneAndUpdate({ googleId }, { $setOnInsert: {
        googleId, name, email: `mycourses-demo-${index}@example.com`, role: role === "teacher" ? "teacher" : "student", isDemo: true, teacherApplication: application,
      } }, { upsert: true, returnDocument: "after", runValidators: true, session });
      if (!user.isDemo) throw new Error("Demo identity conflicts with a real user.");
      users.push(user);
    }
    const subjects = [
      ["[Demo] Web Development Fundamentals", "Build accessible pages with HTML, CSS, and JavaScript.", 0],
      ["[Demo] Node.js and Express", "Design APIs, validate requests, and manage server sessions.", 0],
      ["[Demo] MongoDB Essentials", "Model documents and practice queries, indexes, and aggregation.", 1],
      ["[Demo] Software Engineering", "Practice requirements, version control, testing, and code review.", 1],
    ];
    const courses = [];
    for (const [title, description, teacher] of subjects) {
      if (users[teacher].deletedAt) { courses.push(null); continue; }
      courses.push(await Course.findOneAndUpdate({ title, teacherId: users[teacher]._id }, { $setOnInsert: { title, description, teacherId: users[teacher]._id, teacherName: users[teacher].name } }, { upsert: true, returnDocument: "after", runValidators: true, session }));
    }
    for (const [student, course] of [[2, 0], [2, 1], [3, 0], [3, 2], [4, 3]]) {
      if (users[student].deletedAt || !courses[course]) continue;
      const pair = { studentId: users[student]._id, courseId: courses[course]._id };
      await Enrollment.updateOne(pair, { $setOnInsert: pair }, { upsert: true, session });
    }
  });
  console.log("Demo seed complete: 6 fictional users, up to 4 courses and 5 enrollments. Existing user decisions are preserved.");
}
async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([User.init(), Course.init(), Enrollment.init()]);
  await seedDemo();
}
if (require.main === module) main().catch(err => { console.error("Demo seed failed:", err.name, "Check database connectivity and configuration."); process.exitCode = 1; }).finally(() => mongoose.disconnect());
module.exports = { seedDemo };
