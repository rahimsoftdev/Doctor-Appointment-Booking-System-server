import { z } from "zod";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_SLOT_REGEX = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;

// Zod schema for POST /api/v1/payments/checkout-session
export const createCheckoutSessionSchema = z.object({
  doctorId: z
    .string({ error: "Doctor ID is required" })
    .trim()
    .min(1, "Doctor ID is required"),
  appointmentDate: z
    .string({ error: "Appointment date is required" })
    .trim()
    .regex(DATE_REGEX, "Appointment date must be in YYYY-MM-DD format"),
  timeSlot: z
    .string({ error: "Time slot is required" })
    .trim()
    .regex(TIME_SLOT_REGEX, "Use valid time slot format like 10:00 AM"),
  symptoms: z
    .string({ error: "Please describe your symptoms or reason" })
    .trim()
    .min(5, "Symptoms must be at least 5 characters")
    .max(500, "Symptoms cannot exceed 500 characters"),
});

// Zod schema for POST /api/v1/payments/verify-session
export const verifyCheckoutSessionSchema = z.object({
  sessionId: z
    .string({ error: "Stripe session ID is required" })
    .trim()
    .min(1, "Stripe session ID is required"),
});

// Zod schema for GET /api/v1/payments (Admin list with search, filter, pagination)
export const listPaymentsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  status: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z.enum(["Pending", "Paid", "Failed"], {
        error: "Invalid payment status filter",
      })
    )
    .optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});
