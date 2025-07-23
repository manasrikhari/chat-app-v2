require("dotenv").config();

const JWT_SECRET =
  process.env.JWT_SECRET || "fallback-secret-key-for-development";

console.log("🔑 JWT_SECRET loaded:", JWT_SECRET ? "exists" : "missing");
console.log("🔑 JWT_SECRET value:", JWT_SECRET);

module.exports = { JWT_SECRET };
