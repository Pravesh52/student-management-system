// Min 8 characters, 1 number, 1 special character
export const validatePasswordStrength = (password = "") => {
  if (password.length < 8) return "Password must contain at least 8 characters.";
  if (!/\d/.test(password)) return "Password must contain at least one number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Password must contain at least one special character.";
  return null;
};
