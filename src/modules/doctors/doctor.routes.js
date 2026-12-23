import { Router } from "express";
import {
  getDoctorById,
  getDoctors,
  getMyDoctorProfile,
  updateMyDoctorProfile,
} from "./doctor.controller.js";
import {
  getDoctorDetailsQuerySchema,
  listDoctorsQuerySchema,
  updateMyDoctorProfileSchema,
} from "./doctor.validation.js";
import {
  verifyDoctor,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import {
  validateBody,
  validateQuery,
} from "../../middlewares/validate.middleware.js";

const router = Router();

// Public doctor directory & details routes
router.get("/", validateQuery(listDoctorsQuerySchema), getDoctors);

// Authenticated doctor self-management routes (must stay above /:id)
router.get("/me", verifyToken, verifyDoctor, getMyDoctorProfile);
router.put(
  "/me",
  verifyToken,
  verifyDoctor,
  validateBody(updateMyDoctorProfileSchema),
  updateMyDoctorProfile
);

// Public doctor details & slot availability route
router.get("/:id", validateQuery(getDoctorDetailsQuerySchema), getDoctorById);

export default router;
