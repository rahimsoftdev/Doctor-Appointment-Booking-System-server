import { z } from "zod";

// Zod schema for POST /api/v1/doctor-applications
export const createDoctorApplicationSchema = z.object({
  specialization: z
    .string({ error: "Specialization is required" })
    .trim()
    .min(1, "Specialization is required"),
  qualification: z
    .string({ error: "Qualification is required" })
    .trim()
    .min(3, "Qualification must be at least 3 characters")
    .max(120, "Qualification cannot exceed 120 characters"),
  licenseNumber: z
    .string({ error: "BMDC license number is required" })
    .trim()
    .min(4, "BMDC license number must be at least 4 characters")
    .max(40, "BMDC license number cannot exceed 40 characters")
    .regex(
      /^[A-Za-z0-9-]+$/,
      "BMDC license number can only contain letters, numbers, and hyphens"
    ),
  experienceYears: z.preprocess(
    (val) =>
      val === "" || val === null || val === undefined ? undefined : Number(val),
    z
      .number({ error: "Experience years must be a valid number" })
      .int("Experience years must be a whole number")
      .min(0, "Experience years cannot be negative")
      .max(60, "Experience years cannot exceed 60")
  ),
  consultationFee: z.preprocess(
    (val) =>
      val === "" || val === null || val === undefined ? undefined : Number(val),
    z
      .number({ error: "Consultation fee must be a valid number" })
      .min(100, "Consultation fee must be at least 100")
      .max(50000, "Consultation fee cannot exceed 50000")
  ),
  chamberAddress: z
    .string({ error: "Chamber address is required" })
    .trim()
    .min(6, "Chamber address must be at least 6 characters")
    .max(200, "Chamber address cannot exceed 200 characters"),
  bio: z
    .string({ error: "Short bio is required" })
    .trim()
    .min(20, "Bio must be at least 20 characters")
    .max(500, "Bio cannot exceed 500 characters"),
});

// Zod schema for PATCH /api/v1/doctor-applications/:id/reject
export const rejectDoctorApplicationSchema = z.object({
  rejectionReason: z
    .string({ error: "Rejection reason must be a string" })
    .trim()
    .max(300, "Rejection reason cannot exceed 300 characters")
    .optional()
    .default(""),
});

// Zod schema for GET /api/v1/doctor-applications query params
export const listDoctorApplicationsQuerySchema = z.object({
  status: z.enum(["Pending", "Approved", "Rejected"]).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
