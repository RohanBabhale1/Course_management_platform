const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const request = require("supertest");
const { MemoryStore } = require("express-session");
// Test database is isolated; never load the developer's database URI into mongoose.
process.env.GOOGLE_CLIENT_ID = "test-client";
process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";
process.env.SESSION_SECRET = "test-session-secret-at-least-thirty-two-characters";
process.env.BASE_URL = "http://localhost:3000";
process.env.ADMIN_EMAIL = "babhale.rohan6@gmail.com";
process.env.NODE_ENV = "test";
const { createApp } = require("../backend/server");
const { verifyGoogle } = require("../backend/config/passport");
const User = require("../backend/models/User");
const Course = require("../backend/models/Course");
const Enrollment = require("../backend/models/Enrollment");
const AuditLog = require("../backend/models/AuditLog");
const { seedDemo } = require("../scripts/seed-demo");
let repl, app, store, admin, student, teacher, other, applicant;
async function user(name, role, status = "none") {
  return User.create({ name, email: `${name}@example.com`, googleId: `google-${name}`, role, teacherApplication: { status } });
}
async function cookie(user) {
  const sid = crypto.randomBytes(18).toString("hex");
  await new Promise((resolve, reject) => store.set(sid, { cookie: { maxAge: 3600000, httpOnly: true, path: "/" }, passport: { user: String(user._id) } }, err => err ? reject(err) : resolve()));
  const signature = crypto.createHmac("sha256", process.env.SESSION_SECRET).update(sid).digest("base64").replace(/=+$/, "");
  return `connect.sid=${encodeURIComponent(`s:${sid}.${signature}`)}`;
}
async function call(method, url, actor, body) {
  let req = request(app)[method](url).set("Origin", process.env.BASE_URL);
  if (actor) req = req.set("Cookie", await cookie(actor));
  if (body) req = req.send(body);
  return req;
}
const application = { institution: "Test University", qualifications: "Masters in computer science with five years teaching experience.", evidenceUrl: "https://example.com/credentials" };
function google(email, id, verified = true) {
  return new Promise((resolve, reject) => verifyGoogle(null, null, { id, displayName: "Google User", emails: [{ value: email }], _json: { email_verified: verified } }, (err, result) => err ? reject(err) : resolve(result)));
}
before(async () => {
  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(repl.getUri());
  await Promise.all([User.init(), Course.init(), Enrollment.init(), AuditLog.init()]);
  store = new MemoryStore(); app = createApp(store);
  admin = await user("admin", "admin"); student = await user("student", "student");
  teacher = await user("teacher", "teacher", "approved"); other = await user("other", "teacher", "approved"); applicant = await user("applicant", null);
}, { timeout: 600000 });
after(async () => { await mongoose.disconnect(); if (repl) await repl.stop(); });
test("anonymous and students cannot administer users or courses", async () => {
  assert.equal((await call("get", "/api/admin/users")).status, 401);
  assert.equal((await call("get", "/api/admin/users", student)).status, 403);
  assert.equal((await call("post", "/api/courses", student, { title: "Bad", description: "Bad" })).status, 403);
});
test("students cannot open or submit teacher applications", async () => {
  const page = await call("get", "/teacher-application.html", student);
  assert.equal(page.status, 302); assert.equal(page.headers.location, "/student-dashboard.html");
  assert.equal((await call("post", "/api/teacher-application", student, application)).status, 403);
  assert.equal((await User.findById(student._id)).teacherApplication.status, "none");
  const dashboard = await request(app).get("/student-dashboard.html");
  assert.ok(!dashboard.text.includes('href="teacher-application.html"'));
  assert.equal((await call("get", "/teacher-application.html", applicant)).status, 200);
});
test("self-assigned teacher and admin roles are rejected", async () => {
  for (const role of ["teacher", "admin"]) assert.equal((await call("post", "/auth/role", applicant, { role })).status, 400);
  assert.equal((await User.findById(applicant._id)).role, null);
});
test("application validation, pending state, and duplicate protection", async () => {
  assert.equal((await call("post", "/api/teacher-application", applicant, { ...application, evidenceUrl: "javascript:alert(1)" })).status, 400);
  assert.equal((await call("post", "/api/teacher-application", applicant, application)).status, 201);
  const updated = await User.findById(applicant._id);
  assert.equal(updated.role, "student"); assert.equal(updated.teacherApplication.status, "pending");
  assert.equal((await call("post", "/api/teacher-application", applicant, application)).status, 409);
  assert.equal((await call("post", "/api/courses", applicant, { title: "Bad", description: "Bad" })).status, 403);
});
test("only admin can approve; review note required; approval takes effect on an existing session", async () => {
  const sessionCookie = await cookie(applicant);
  const url = `/api/admin/users/${applicant._id}/teacher`;
  assert.equal((await call("patch", url, teacher, { decision: "approve", note: "Reviewed" })).status, 403);
  assert.equal((await call("patch", url, admin, { decision: "approve", note: "" })).status, 400);
  assert.equal((await call("patch", url, admin, { decision: "approve", note: "Verified university profile." })).status, 200);
  assert.equal((await request(app).post("/api/courses").set("Origin", process.env.BASE_URL).set("Cookie", sessionCookie).send({ title: "Approved course", description: "Course content" })).status, 201);
  assert.equal((await call("patch", url, admin, { decision: "approve", note: "Again" })).status, 409);
});
test("teachers can only manage their own courses; admin manages every course", async () => {
  const created = await call("post", "/api/courses", teacher, { title: "Ownership", description: "Test course" }); assert.equal(created.status, 201);
  const id = created.body.course._id;
  assert.equal((await call("put", `/api/courses/${id}`, other, { title: "Hijack", description: "No" })).status, 404);
  assert.equal((await call("get", `/api/courses/${id}/students`, other)).status, 404);
  assert.equal((await call("put", `/api/courses/${id}`, admin, { title: "Admin update", description: "Updated" })).status, 200);
  assert.equal((await call("post", `/api/enroll/${id}`, student)).status, 201);
  assert.equal((await call("post", `/api/enroll/${id}`, student)).status, 400);
  assert.equal((await call("get", `/api/courses/${id}/students`, admin)).body.length, 1);
  assert.equal((await call("delete", `/api/courses/${id}/students/${student._id}`, admin)).status, 200);
  await call("post", `/api/enroll/${id}`, student);
  assert.equal((await call("delete", `/api/courses/${id}`, admin)).status, 200);
  assert.equal(await Enrollment.countDocuments({ courseId: id }), 0);
});
test("revocation removes teacher access from existing sessions and allows reapplication", async () => {
  const sessionCookie = await cookie(applicant);
  assert.equal((await call("patch", `/api/admin/users/${applicant._id}/teacher`, admin, { decision: "revoke", note: "Credentials need updating." })).status, 200);
  assert.equal((await request(app).post("/api/courses").set("Origin", process.env.BASE_URL).set("Cookie", sessionCookie).send({ title: "No", description: "No" })).status, 403);
  assert.equal((await call("post", "/api/teacher-application", applicant, application)).status, 201);
  assert.equal((await call("patch", `/api/admin/users/${applicant._id}/teacher`, admin, { decision: "reject", note: "Cannot verify evidence." })).status, 200);
  assert.equal((await User.findById(applicant._id)).teacherApplication.reviewNote, "Cannot verify evidence.");
});
test("delete user cleans up courses and enrollments, blocks existing session and Google re-registration", async () => {
  const doomed = await user("doomed", "teacher", "approved"); const sessionCookie = await cookie(doomed);
  const course = await Course.create({ title: "Doomed", description: "Example", teacherId: doomed._id, teacherName: doomed.name });
  await Enrollment.create({ courseId: course._id, studentId: student._id });
  assert.equal((await call("delete", `/api/admin/users/${doomed._id}`, admin)).status, 200);
  assert.equal(await Course.countDocuments({ teacherId: doomed._id }), 0); assert.equal(await Enrollment.countDocuments({ courseId: course._id }), 0);
  assert.equal((await request(app).get("/auth/user").set("Cookie", sessionCookie)).status, 401);
  assert.equal(await google(doomed.email, doomed.googleId), false);
  assert.ok((await User.findById(doomed._id)).deletedAt);
});
test("administrator cannot be deleted or demoted", async () => {
  assert.equal((await call("delete", `/api/admin/users/${admin._id}`, admin)).status, 403);
  assert.equal((await call("patch", `/api/admin/users/${admin._id}/teacher`, admin, { decision: "revoke", note: "Try" })).status, 403);
});
test("Google grants owner admin only with verified identity; demo and identity mismatch blocked", async () => {
  assert.equal(await google(process.env.ADMIN_EMAIL, "owner-google", false), false);
  const owner = await google(process.env.ADMIN_EMAIL, "owner-google"); assert.equal(owner.role, "admin");
  assert.equal(await google(process.env.ADMIN_EMAIL, "different-google"), false);
  const legacy = await user("legacy", "teacher");
  assert.equal((await google(legacy.email, legacy.googleId)).role, "student");
});
test("cross-origin mutations, malformed IDs and invalid course payloads are rejected", async () => {
  assert.equal((await request(app).post("/auth/logout").set("Origin", "https://evil.example").set("Cookie", await cookie(admin))).status, 403);
  assert.equal((await request(app).post("/auth/logout").set("Cookie", await cookie(admin))).status, 403);
  assert.equal((await call("delete", "/api/admin/users/not-an-id", admin)).status, 400);
  assert.equal((await call("post", "/api/courses", teacher, { title: {}, description: "Test" })).status, 400);
  assert.equal((await call("post", "/api/courses", teacher, { title: " ", description: "Test" })).status, 400);
});
test("Google OAuth uses state and logout destroys session", async () => {
  const response = await request(app).get("/auth/google"); assert.equal(response.status, 302);
  assert.ok(new URL(response.headers.location).searchParams.get("state"));
  const sessionCookie = await cookie(student);
  assert.equal((await request(app).post("/auth/logout").set("Origin", process.env.BASE_URL).set("Cookie", sessionCookie)).status, 302);
  assert.equal((await request(app).get("/auth/user").set("Cookie", sessionCookie)).status, 401);
});
test("admin actions have an audit record", async () => {
  const audit = await call("get", "/api/admin/audit", admin); assert.equal(audit.status, 200);
  for (const action of ["teacher.approve", "teacher.reject", "teacher.revoke", "user.delete"]) assert.ok(audit.body.some(entry => entry.action === action));
});
test("demo seed is repeatable and cannot be used to authenticate", async () => {
  await seedDemo(); const count = await Course.countDocuments(); await seedDemo();
  assert.equal(await User.countDocuments({ isDemo: true }), 6); assert.equal(await Course.countDocuments(), count);
  const demo = await User.findOne({ isDemo: true }); assert.equal(await google(demo.email, demo.googleId), false);
  assert.equal((await call("get", "/auth/user", demo)).status, 401);
});
test("new pages and health are served", async () => {
  for (const url of ["/", "/admin.html", "/health"]) assert.equal((await request(app).get(url)).status, 200);
});
