const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "babhale.rohan6@gmail.com").trim().toLowerCase();
const isOwner = (user) => user?.email?.toLowerCase() === ADMIN_EMAIL;
module.exports = { ADMIN_EMAIL, isOwner };
