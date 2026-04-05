// tests/helpers/testAuth.js
import jwt from "jsonwebtoken";

export const createToken = (user) => {
  return jwt.sign(
    { id: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};