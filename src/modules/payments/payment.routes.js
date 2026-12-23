import { Router } from "express";
import {
  createCheckoutSession,
  listAllPayments,
  verifyCheckoutSession,
} from "./payment.controller.js";
import {
  createCheckoutSessionSchema,
  listPaymentsQuerySchema,
  verifyCheckoutSessionSchema,
} from "./payment.validation.js";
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

// Admin payment monitoring route
router.get(
  "/",
  verifyToken,
  verifyAdmin,
  validateQuery(listPaymentsQuerySchema),
  listAllPayments
);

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
