import crypto from "crypto";

// Temporary password, e.g. CF@4821. First login par change karna compulsory hai.
const generateTempPassword = () => `CF@${crypto.randomInt(1000, 10000)}`;

export default generateTempPassword;
