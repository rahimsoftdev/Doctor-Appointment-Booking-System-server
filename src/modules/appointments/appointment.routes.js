import { Router } from "express";
import {
  handleDoctorAppointmentAction,
  listAllAppointments,
  listDoctorAppointments,
  listMyAppointments,
} from "./appointment.controller.js";
import {
  doctorAppointmentActionSchema,
  listAppointmentsQuerySchema,
} from "./appointment.validation.js";
import {
  verifyAdmin,
  verifyDoctor,
  verifyPatient,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import {
  validateBody,
  validateQuery,
} from "../../middlewares/validate.middleware.js";

const router = Router();

// Role-scoped GET routes
router.get(
  "/my",
  verifyToken,
  verifyPatient,
  validateQuery(listAppointmentsQuerySchema),
  listMyAppointments
);

router.get(
  "/doctor",
  verifyToken,
  verifyDoctor,
  validateQuery(listAppointmentsQuerySchema),
  listDoctorAppointments
);

router.get(
  "/",
  verifyToken,
  verifyAdmin,
  validateQuery(listAppointmentsQuerySchema),
  listAllAppointments
);

// Doctor-only status & date-change route
router.patch(
  "/:id/doctor-action",
  verifyToken,
  verifyDoctor,
  validateBody(doctorAppointmentActionSchema),
  handleDoctorAppointmentAction
);

export default router;
