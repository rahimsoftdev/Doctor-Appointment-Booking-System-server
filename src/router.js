import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import appointmentRoutes from "./modules/appointments/appointment.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import doctorApplicationRoutes from "./modules/doctorApplications/doctorApplication.routes.js";
import doctorRoutes from "./modules/doctors/doctor.routes.js";
import healthPostRoutes from "./modules/healthPosts/healthPost.routes.js";
import paymentRoutes from "./modules/payments/payment.routes.js";
import userRoutes from "./modules/users/user.routes.js";

const router = Router();

// Central API v1 module routes
router.use("/auth", authRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/doctor-applications", doctorApplicationRoutes);
router.use("/doctors", doctorRoutes);
router.use("/health-posts", healthPostRoutes);
router.use("/payments", paymentRoutes);
router.use("/users", userRoutes);

export default router;
