import { Router } from "express";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  syncJwtFromSession,
} from "./auth.controller.js";
import { verifyToken } from "../../middlewares/auth.middleware.js";

const router = Router();

// Public email & password auth routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Google OAuth JWT sync & logout
router.post("/sync-token", syncJwtFromSession);
router.post("/logout", logoutUser);

// Protected current user route
router.get("/me", verifyToken, getCurrentUser);

export default router;
