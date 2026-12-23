import { z } from "zod";

const VALID_DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const TIME_SLOT_REGEX = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Zod schema for PUT /api/v1/doctors/me
export const updateMyDoctorProfileSchema = z.object({
  availableDays: z
    .array(z.enum(VALID_DAYS, { error: "Invalid day name" }), {
      error: "availableDays must be an array of weekdays",
    })
    .max(7, "Cannot exceed 7 days")
    .optional(),
  timeSlots: z
    .array(
      z
        .string({ error: "Each time slot must be a string" })
        .trim()
        .regex(TIME_SLOT_REGEX, "Use valid time format like 10:00 AM"),
      { error: "timeSlots must be an array of time strings" }
    )
    .max(40, "Cannot exceed 40 time slots")
    .optional(),
  blockedDates: z
    .array(
      z
        .string({ error: "Each blocked date must be a string" })
        .trim()
        .regex(DATE_REGEX, "Use YYYY-MM-DD date format"),
      { error: "blockedDates must be an array of dates" }
    )
    .max(60, "Cannot exceed 60 blocked dates")
    .optional(),
  consultationFee: z
    .preprocess(
      (val) =>
        val === "" || val === null || val === undefined ? undefined : Number(val),
      z
        .number({ error: "Consultation fee must be a valid number" })
        .min(100, "Consultation fee must be at least 100")
        .max(50000, "Consultation fee cannot exceed 50000")
    )
    .optional(),
  chamberAddress: z
    .string({ error: "Chamber address must be a string" })
    .trim()
    .min(6, "Chamber address must be at least 6 characters")
    .max(200, "Chamber address cannot exceed 200 characters")
    .optional(),
  bio: z
    .string({ error: "Bio must be a string" })
    .trim()
    .min(20, "Bio must be at least 20 characters")
    .max(500, "Bio cannot exceed 500 characters")
    .optional(),
  isAvailable: z
    .boolean({ error: "isAvailable must be a boolean" })
    .optional(),
});

// Zod schema for GET /api/v1/doctors (search, filter, sort, pagination)
export const listDoctorsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  specialization: z.string().trim().max(80).optional().default(""),
  minFee: z
    .preprocess(
      (val) =>
        val === "" || val === null || val === undefined ? undefined : Number(val),
      z.number({ error: "minFee must be a number" }).min(0)
    )
    .optional(),
  maxFee: z
    .preprocess(
      (val) =>
        val === "" || val === null || val === undefined ? undefined : Number(val),
      z.number({ error: "maxFee must be a number" }).min(0)
    )
    .optional(),
  day: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z.enum(VALID_DAYS, { error: "Invalid day filter" })
    )
    .optional(),
  sortBy: z
    .enum(["consultationFee", "experienceYears", "rating", "createdAt"])
    .optional()
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(9),
});

// Zod schema for GET /api/v1/doctors/:id?date=YYYY-MM-DD
export const getDoctorDetailsQuerySchema = z.object({
  date: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z
        .string()
        .trim()
        .regex(DATE_REGEX, "Use YYYY-MM-DD date format")
    )
    .optional(),
});
