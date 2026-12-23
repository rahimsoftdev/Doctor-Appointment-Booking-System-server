import { z } from "zod";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_SLOT_REGEX = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;

// Zod schema for GET /api/v1/appointments* query params
export const listAppointmentsQuerySchema = z.object({
  status: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z.enum(["Pending", "Paid", "Approved", "Completed", "Cancelled"])
    )
    .optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

// Zod schema for PATCH /api/v1/appointments/:id/doctor-action
export const doctorAppointmentActionSchema = z
  .object({
    action: z.enum(["approve", "complete", "reschedule", "cancel"], {
      error: "Action must be approve, complete, reschedule, or cancel",
    }),
    reason: z
      .string({ error: "Reason must be a string" })
      .trim()
      .max(300, "Reason cannot exceed 300 characters")
      .optional()
      .default(""),
    newDate: z
      .preprocess(
        (val) => (val === "" || val === null ? undefined : val),
        z.string().trim().regex(DATE_REGEX, "Use YYYY-MM-DD date format")
      )
      .optional(),
    newTimeSlot: z
      .preprocess(
        (val) => (val === "" || val === null ? undefined : val),
        z
          .string()
          .trim()
          .regex(TIME_SLOT_REGEX, "Use valid time format like 10:00 AM")
      )
      .optional(),
    suggestedDate: z
      .preprocess(
        (val) => (val === "" || val === null ? undefined : val),
        z.string().trim().regex(DATE_REGEX, "Use YYYY-MM-DD date format")
      )
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === "reschedule") {
      if (!data.newDate) {
        ctx.addIssue({
          code: "custom",
          path: ["newDate"],
          message: "New appointment date is required to reschedule",
        });
      }
      if (!data.newTimeSlot) {
        ctx.addIssue({
          code: "custom",
          path: ["newTimeSlot"],
          message: "New time slot is required to reschedule",
        });
      }
      if (data.reason.length < 5) {
        ctx.addIssue({
          code: "custom",
          path: ["reason"],
          message: "Please provide a reason (at least 5 characters)",
        });
      }
    }

    if (data.action === "cancel" && data.reason.length < 5) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "Please provide a cancellation reason (at least 5 characters)",
      });
    }
  });
