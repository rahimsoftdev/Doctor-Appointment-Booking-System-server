import { Router } from "express";
import {
  createCheckoutSession,
  verifyCheckoutSession,
} from "./payment.controller.js";
import {
  createCheckoutSessionSchema,
  verifyCheckoutSessionSchema,
} from "./payment.validation.js";
import {
  verifyPatient,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";

const router = Router();

// Patient Stripe checkout & verification routes
router.post(
  "/checkout-session",
  verifyToken,
  verifyPatient,
  validateBody(createCheckoutSessionSchema),
  createCheckoutSession
);

router.post(
  "/verify-session",
  verifyToken,
  verifyPatient,
  validateBody(verifyCheckoutSessionSchema),
  verifyCheckoutSession
);

export default router;
