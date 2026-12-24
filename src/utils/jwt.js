import jwt from "jsonwebtoken";

const COOKIE_NAME = "token";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Sign a JWT payload containing userId, email, and role
export function signJwtToken(payload) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in environment variables");
  }
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

// Verify incoming JWT token signature and expiration
export function verifyJwtToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in environment variables");
  }
  return jwt.verify(token, secret);
}

// Store JWT safely in an httpOnly cookie to protect against XSS
export function setJwtCookie(res, token) {
  const isProd =
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: SEVEN_DAYS_MS,
    path: "/",
  });
}

// Clear JWT cookie on logout
export function clearJwtCookie(res) {
  const isProd =
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  });
}
