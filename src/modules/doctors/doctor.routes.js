import { Router } from "express";
import {
  getMyDoctorProfile,
  updateMyDoctorProfile,
} from "./doctor.controller.js";
import { updateMyDoctorProfileSchema } from "./doctor.validation.js";
import {
  verifyDoctor,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";

const router = Router();

// Authenticated doctor self-management routes
router.get("/me", verifyToken, verifyDoctor, getMyDoctorProfile);
router.put(
  "/me",
  verifyToken,
  verifyDoctor,
  validateBody(updateMyDoctorProfileSchema),
  updateMyDoctorProfile
);

export default router;
