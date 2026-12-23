import mongoose from "mongoose";
import { verifyJwtToken } from "../utils/jwt.js";

// Authentication middleware: verifies JWT from httpOnly cookie (or Bearer header)
export async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

    const token = req.cookies?.token || bearerToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: No authentication token provided",
      });
    }

    const decoded = verifyJwtToken(token);
    const db = mongoose.connection.db;

    if (!db) {
      return res.status(503).json({
        success: false,
        message: "Database connection not ready",
      });
    }

    // Re-check user from MongoDB to enforce real-time block and role changes
    const user = await db
      .collection("user")
      .findOne({ email: decoded.email?.toLowerCase() });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User account no longer exists",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Access denied: Your account has been blocked",
      });
    }

    req.user = {
      id: user.id || user._id?.toString(),
      name: user.name,
      email: user.email,
      image: user.image || "",
      phone: user.phone || "",
      address: user.address || "",
      role: user.role || "patient",
      isBlocked: Boolean(user.isBlocked),
    };

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Invalid or expired token",
    });
  }
}

// Role-checking authorization middleware factory
export function verifyRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Authentication required",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You do not have permission for this action",
      });
    }

    next();
  };
}

export const verifyAdmin = verifyRole("admin");
export const verifyDoctor = verifyRole("doctor");
export const verifyPatient = verifyRole("patient");
