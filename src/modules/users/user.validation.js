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
