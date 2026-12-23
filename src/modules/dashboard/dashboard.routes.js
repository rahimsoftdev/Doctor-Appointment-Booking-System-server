import { Router } from "express";
import {
  adminOverview,
  doctorOverview,
  patientOverview,
} from "./dashboard.controller.js";
import {
  verifyAdmin,
  verifyDoctor,
  verifyPatient,
  verifyToken,
} from "../../middlewares/auth.middleware.js";

const router = Router();

router.get("/admin", verifyToken, verifyAdmin, adminOverview);
router.get("/doctor", verifyToken, verifyDoctor, doctorOverview);
router.get("/patient", verifyToken, verifyPatient, patientOverview);

export default router;
