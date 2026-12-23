import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import appointmentRoutes from "./modules/appointments/appointment.routes.js";
import doctorApplicationRoutes from "./modules/doctorApplications/doctorApplication.routes.js";
import doctorRoutes from "./modules/doctors/doctor.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";

const router = Router();

// Central API v1 module routes
router.use("/auth", authRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/doctor-applications", doctorApplicationRoutes);
router.use("/doctors", doctorRoutes);
router.use("/payments", paymentRoutes);

export default router;
