const router = require("express").Router();
const User = require("../models/User");
const { isAuthenticated } = require("../middleware/authMiddleware");
router.post("/teacher-application", isAuthenticated, async (req, res, next) => {
  try {
    if (req.user.role === "student" && !["pending", "rejected"].includes(req.user.teacherApplication?.status))
      return res.status(403).json({ message: "Student accounts cannot register as teachers." });
    const { institution, qualifications, evidenceUrl } = req.body;
    if (typeof institution !== "string" || institution.trim().length < 2 || institution.length > 200 ||
        typeof qualifications !== "string" || qualifications.trim().length < 30 || qualifications.length > 2000 ||
        typeof evidenceUrl !== "string" || evidenceUrl.length > 500)
      return res.status(400).json({ message: "Provide your institution, qualifications (30-2000 characters), and a public credential/profile URL." });
    let url;
    try { url = new URL(evidenceUrl); } catch { return res.status(400).json({ message: "Provide a valid HTTPS evidence URL." }); }
    if (url.protocol !== "https:" || url.username || url.password) return res.status(400).json({ message: "Evidence must be an HTTPS URL without credentials." });
    const user = await User.findOneAndUpdate({
      _id: req.user._id, deletedAt: null, role: { $in: [null, "student", "teacher"] },
      "teacherApplication.status": { $nin: ["pending", "approved"] },
      $or: [{ role: null }, { "teacherApplication.status": "rejected" }],
    }, { $set: { role: "student", teacherApplication: { status: "pending", institution: institution.trim(), qualifications: qualifications.trim(), evidenceUrl: url.href, submittedAt: new Date() } } }, { returnDocument: "after", runValidators: true });
    if (!user) return res.status(409).json({ message: "An application is already pending, approved, or this account is ineligible." });
    res.status(201).json({ success: true, status: "pending" });
  } catch (err) { next(err); }
});
module.exports = router;
