import { Router } from "express";
import authRoutes from "./modules/auth/auth.routes.js";
import doctorApplicationRoutes from "./modules/doctorApplications/doctorApplication.routes.js";
import doctorRoutes from "./modules/doctors/doctor.routes.js";

const router = Router();

// Central API v1 module routes
router.use("/auth", authRoutes);
router.use("/doctor-applications", doctorApplicationRoutes);
router.use("/doctors", doctorRoutes);

export default router;
