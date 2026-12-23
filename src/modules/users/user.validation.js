import { z } from "zod";

// Zod schema for GET /api/v1/users (search, filter, pagination)
export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  role: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z.enum(["patient", "doctor", "admin"], { error: "Invalid role filter" })
    )
    .optional(),
  status: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z.enum(["active", "blocked"], { error: "Invalid status filter" })
    )
    .optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

// Zod schema for PATCH /api/v1/users/:id/role
export const updateUserRoleSchema = z.object({
  role: z.enum(["patient", "doctor", "admin"], {
    error: "Role must be patient, doctor, or admin",
  }),
});

// Zod schema for PATCH /api/v1/users/:id/block
export const updateUserBlockSchema = z.object({
  isBlocked: z.boolean({ error: "isBlocked must be a boolean" }),
});

// Zod schema for PUT /api/v1/users/me (self-profile update for any authenticated role)
export const updateMyProfileSchema = z.object({
  name: z
    .string({ error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name cannot exceed 80 characters"),
  phone: z
    .string({ error: "Phone must be a string" })
    .trim()
    .max(30, "Phone number cannot exceed 30 characters")
    .refine(
      (val) => !val || /^[+\d\s()-]{6,30}$/.test(val),
      "Enter a valid phone number"
    )
    .optional()
    .default(""),
  address: z
    .string({ error: "Address must be a string" })
    .trim()
    .max(200, "Address cannot exceed 200 characters")
    .optional()
    .default(""),
  image: z
    .string({ error: "Image URL must be a string" })
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Please provide a valid http/https image URL" }
    )
    .optional()
    .default(""),
});
