const mongoose = require("mongoose");
module.exports = mongoose.model("AuditLog", new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  target: { type: mongoose.Schema.Types.ObjectId, required: true },
  note: { type: String, maxlength: 1000 },
}, { timestamps: true }));
