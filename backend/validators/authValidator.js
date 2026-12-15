export const validateLogin = (req, res, next) => {
  const { userId, password, role } = req.body;
  if (!userId?.trim() || !password) {
    return res.status(400).json({ success: false, message: "ID and password are required." });
  }
  if (!["admin", "teacher", "student"].includes(role)) {
    return res.status(400).json({ success: false, message: "Valid login role is required." });
  }
  next();
};

export const validateChangePassword = (req, res, next) => {
  const { oldPassword, newPassword, confirmPassword } = req.body;
  if (!oldPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ success: false, message: "Old, new and confirm password are required." });
  }
  next();
};
