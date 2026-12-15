const bcrypt = require("bcrypt");

const password = "Admin@123";

async function hashPassword() {
    const hashed = await bcrypt.hash(password, 12);
    console.log(hashed);
}

hashPassword();