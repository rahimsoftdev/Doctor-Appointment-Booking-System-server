import { Router } from "express";
import {
  approveDoctorApplication,
  getMyDoctorApplication,
  listDoctorApplications,
  rejectDoctorApplication,
  submitDoctorApplication,
} from "./doctorApplication.controller.js";
import {
  createDoctorApplicationSchema,
  listDoctorApplicationsQuerySchema,
  rejectDoctorApplicationSchema,
} from "./doctorApplication.validation.js";
import {
  verifyAdmin,
  verifyPatient,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import {
  validateBody,
  validateQuery,
} from "../../middlewares/validate.middleware.js";

const router = Router();

// Authenticated patient routes
router.post(
  "/",
  verifyToken,
  verifyPatient,
  validateBody(createDoctorApplicationSchema),
  submitDoctorApplication
);
router.get("/me", verifyToken, getMyDoctorApplication);

// Admin review routes
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  validateQuery(listDoctorApplicationsQuerySchema),
  listDoctorApplications
);
router.patch("/:id/approve", verifyToken, verifyAdmin, approveDoctorApplication);
router.patch(
  "/:id/reject",
  verifyToken,
  verifyAdmin,
  validateBody(rejectDoctorApplicationSchema),
  rejectDoctorApplication
);

export default router;
