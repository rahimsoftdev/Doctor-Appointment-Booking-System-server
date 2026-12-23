import {
  createStripeCheckoutSession,
  getAllPayments,
  verifyStripeSessionAndCreateBooking,
} from "./payment.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// POST /api/v1/payments/checkout-session — Create Stripe Checkout URL before saving appointment
export async function createCheckoutSession(req, res) {
  try {
    const result = await createStripeCheckoutSession(req.user, req.body);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to create Stripe checkout session"
    );
  }
}

// POST /api/v1/payments/verify-session — Verify paid Stripe session and save booking
export async function verifyCheckoutSession(req, res) {
  try {
    const result = await verifyStripeSessionAndCreateBooking(
      req.user,
      req.body.sessionId
    );
    return res.status(result.alreadyVerified ? 200 : 201).json({
      success: true,
      message: result.alreadyVerified
        ? "Payment already verified"
        : "Payment verified and appointment booked successfully",
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to verify payment session"
    );
  }
}

// GET /api/v1/payments — Admin list of all verified payments
export async function listAllPayments(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await getAllPayments(query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to fetch payments");
  }
}
