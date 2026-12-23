import Stripe from "stripe";
import Appointment from "../../schemas/appointment.schema.js";
import Payment from "../../schemas/payment.schema.js";
import { validateBookableSlot } from "../appointments/appointment.service.js";

function createServiceError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw createServiceError(
      503,
      "Stripe payment is not configured yet. Add STRIPE_SECRET_KEY in backend/.env."
    );
  }
  return new Stripe(secretKey);
}

function getClientBaseUrl() {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
}

// Step 1: Validate slot & create Stripe Checkout Session (nothing saved to DB yet)
export async function createStripeCheckoutSession(user, payload) {
  const { doctor, timeSlot } = await validateBookableSlot({
    doctorId: payload.doctorId,
    appointmentDate: payload.appointmentDate,
    timeSlot: payload.timeSlot,
  });

  if (doctor.userId === user.id) {
    throw createServiceError(
      400,
      "You cannot book an appointment with your own doctor profile"
    );
  }

  const stripe = getStripeClient();
  const clientUrl = getClientBaseUrl();
  const doctorIdString = doctor._id.toString();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    customer_email: user.email,
    line_items: [
      {
        price_data: {
          currency: "bdt",
          product_data: {
            name: `Consultation with ${doctor.name}`,
            description: `${doctor.specialization} • ${payload.appointmentDate} at ${timeSlot}`,
          },
          unit_amount: Math.round(doctor.consultationFee * 100),
        },
        quantity: 1,
      },
    ],
    metadata: {
      patientId: user.id,
      patientName: user.name || "Patient",
      patientEmail: user.email,
      doctorId: doctorIdString,
      appointmentDate: payload.appointmentDate,
      timeSlot,
      symptoms: payload.symptoms,
      fee: String(doctor.consultationFee),
    },
    success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${clientUrl}/doctors/${doctorIdString}?payment=cancelled`,
  });

  return {
    url: session.url,
    sessionId: session.id,
  };
}

// Step 2: Verify paid Stripe session on server, then save Appointment & Payment in DB
export async function verifyStripeSessionAndCreateBooking(user, sessionId) {
  const stripe = getStripeClient();

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    throw createServiceError(400, "Invalid or expired Stripe session ID");
  }

  if (!session || session.metadata?.patientId !== user.id) {
    throw createServiceError(
      403,
      "Forbidden: This payment session does not belong to your account"
    );
  }

  if (session.payment_status !== "paid") {
    throw createServiceError(
      400,
      "Payment has not been completed yet. No appointment was booked."
    );
  }

  // Idempotency guard: avoid duplicate inserts if /payment/success is refreshed
  const existingPayment = await Payment.findOne({
    stripeSessionId: session.id,
  });
  if (existingPayment) {
    const existingAppointment = await Appointment.findById(
      existingPayment.appointmentId
    );
    return {
      appointment: existingAppointment,
      payment: existingPayment,
      alreadyVerified: true,
    };
  }

  const { doctorId, appointmentDate, timeSlot, symptoms } = session.metadata;
  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || session.id;

  let validated;
  try {
    validated = await validateBookableSlot({
      doctorId,
      appointmentDate,
      timeSlot,
    });
  } catch (slotError) {
    if (slotError?.statusCode === 409 && transactionId.startsWith("pi_")) {
      try {
        await stripe.refunds.create({ payment_intent: transactionId });
      } catch (refundErr) {
        console.error("Stripe auto-refund failed:", refundErr.message);
      }
      throw createServiceError(
        409,
        "Sorry, this slot was just booked by another patient. Your payment has been refunded."
      );
    }
    throw slotError;
  }

  const { doctor, timeSlot: normalizedSlot } = validated;

  let appointment;
  try {
    appointment = await Appointment.create({
      patientId: user.id,
      patientName: user.name || session.metadata.patientName || "Patient",
      patientEmail: user.email,
      doctorId: doctor._id,
      doctorUserId: doctor.userId,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      chamberAddress: doctor.chamberAddress,
      appointmentDate,
      timeSlot: normalizedSlot,
      symptoms,
      fee: doctor.consultationFee,
      status: "Paid",
      paymentStatus: "Paid",
      transactionId,
    });
  } catch (createErr) {
    if (createErr?.code === 11000 && transactionId.startsWith("pi_")) {
      try {
        await stripe.refunds.create({ payment_intent: transactionId });
      } catch (refundErr) {
        console.error("Stripe duplicate-slot refund failed:", refundErr.message);
      }
      throw createServiceError(
        409,
        "Sorry, this slot was just booked by another patient. Your payment has been refunded."
      );
    }
    throw createErr;
  }

  try {
    const payment = await Payment.create({
      appointmentId: appointment._id,
      patientId: user.id,
      patientName: appointment.patientName,
      patientEmail: appointment.patientEmail,
      doctorId: doctor._id,
      doctorUserId: doctor.userId,
      doctorName: doctor.name,
      amount: doctor.consultationFee,
      currency: session.currency || "bdt",
      gateway: "stripe",
      stripeSessionId: session.id,
      transactionId,
      status: "Paid",
      verifiedAt: new Date(),
    });

    return {
      appointment,
      payment,
      alreadyVerified: false,
    };
  } catch (paymentErr) {
    await Appointment.findByIdAndDelete(appointment._id);
    throw paymentErr;
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Admin: list all payments with search, status filter, pagination, and total revenue
export async function getAllPayments({
  search = "",
  status,
  page = 1,
  limit = 10,
} = {}) {
  const filter = {};
  if (status) {
    filter.status = status;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { patientName: regex },
      { patientEmail: regex },
      { doctorName: regex },
      { transactionId: regex },
    ];
  }

  const skip = (page - 1) * limit;

  const [payments, total, revenueAgg] = await Promise.all([
    Payment.find(filter)
      .sort({ verifiedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(filter),
    Payment.aggregate([
      { $match: { status: "Paid" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    payments,
    totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}
