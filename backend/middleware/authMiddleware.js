const authenticated = req => Boolean(req.isAuthenticated?.() && req.user && !req.user.deletedAt);
const approvedTeacher = user => user?.role === "teacher" && user.teacherApplication?.status === "approved";
const isAuthenticated = (req, res, next) => authenticated(req) ? next() : res.status(401).json({ message: "Please sign in." });
const guard = check => (req, res, next) => isAuthenticated(req, res, () => check(req.user) ? next() : res.status(403).json({ message: "You do not have permission for this action." }));
const isAdmin = guard(user => user.role === "admin");
const isTeacher = guard(user => user.role === "admin" || approvedTeacher(user));
const isStudent = guard(user => user.role === "student");
module.exports = { isAuthenticated, isAdmin, isTeacher, isStudent, approvedTeacher };
