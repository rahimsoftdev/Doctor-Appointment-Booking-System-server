import { z } from "zod";

export const HEALTH_POST_CATEGORIES = [
  "Cardiology",
  "Dermatology",
  "Medicine",
  "Pediatrics",
  "Neurology",
  "Orthopedics",
  "Eye Care",
  "Dental",
  "Seasonal & Infectious",
  "Nutrition & Lifestyle",
];

function sanitizeStringArray(val) {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return val;
}

const optionalImageUrlSchema = z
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
  .default("");

const possibleDiseasesSchema = z.preprocess(
  sanitizeStringArray,
  z
    .array(
      z
        .string({ error: "Each disease entry must be a string" })
        .trim()
        .min(2, "Each disease name must be at least 2 characters")
        .max(100, "Disease name cannot exceed 100 characters"),
      { error: "Possible diseases must be a list of disease names" }
    )
    .min(1, "Add at least 1 possible disease")
    .max(12, "Cannot list more than 12 diseases")
);

const remediesSchema = z.preprocess(
  sanitizeStringArray,
  z
    .array(
      z
        .string({ error: "Each remedy entry must be a string" })
        .trim()
        .min(3, "Each prevention or remedy must be at least 3 characters")
        .max(250, "Each remedy cannot exceed 250 characters"),
      { error: "Remedies must be a list of prevention tips" }
    )
    .min(1, "Add at least 1 prevention tip or remedy")
    .max(12, "Cannot list more than 12 remedies")
);

// Zod schema for POST /api/v1/health-posts (Doctor creates post)
export const createHealthPostSchema = z.object({
  title: z
    .string({ error: "Title is required" })
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(150, "Title cannot exceed 150 characters"),
  image: optionalImageUrlSchema,
  category: z.enum(HEALTH_POST_CATEGORIES, {
    error: "Please select a valid health category",
  }),
  description: z
    .string({ error: "Description is required" })
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(3000, "Description cannot exceed 3000 characters"),
  possibleDiseases: possibleDiseasesSchema,
  remedies: remediesSchema,
});

// Zod schema for PUT /api/v1/health-posts/:id (Doctor updates own post)
export const updateHealthPostSchema = createHealthPostSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

// Zod schema for GET list queries (public, doctor/my, admin)
export const listHealthPostsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  status: z
    .preprocess(
      (val) => (val === "" || val === null ? undefined : val),
      z.enum(["approved", "rejected"], {
        error: "Status must be approved or rejected",
      })
    )
    .optional(),
  sortBy: z
    .enum(["createdAt", "title"])
    .optional()
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).optional().default("desc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(9),
});

// Zod schema for PATCH /api/v1/health-posts/:id/status (Admin approve/reject)
export const moderateHealthPostStatusSchema = z
  .object({
    status: z.enum(["approved", "rejected"], {
      error: "Status must be approved or rejected",
    }),
    rejectionMessage: z
      .string({ error: "Rejection message must be a string" })
      .trim()
      .max(500, "Rejection message cannot exceed 500 characters")
      .optional()
      .default(""),
  })
  .superRefine((data, ctx) => {
    if (data.status === "rejected" && data.rejectionMessage.trim().length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionMessage"],
        message:
          "Please provide a clear rejection message (at least 5 characters)",
      });
    }
  });
