const mongoose = require("mongoose");
function sameOrigin(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  if (req.get("origin") !== new URL(process.env.BASE_URL).origin)
    return res.status(403).json({ message: "Request origin is not allowed." });
  next();
}
function validateId(req, res, next, value) {
  if (!mongoose.isObjectIdOrHexString(value)) return res.status(400).json({ message: "Invalid resource ID." });
  next();
}
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.name === "ValidationError" || err.name === "CastError" || err.type === "entity.parse.failed" ? 400 : err.code === 11000 ? 409 : err.status === 413 ? 413 : 500;
  if (status === 500) console.error("Request failed:", err.name);
  res.status(status).json({ message: status === 400 ? "Invalid request data." : status === 409 ? "This record already exists." : status === 413 ? "Request is too large." : "Server error. Please try again." });
}
module.exports = { sameOrigin, validateId, errorHandler };
