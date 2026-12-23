// Reusable Zod request validation middlewares for Express 5 routes

function formatZodIssues(zodError) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join(".") || "body",
    message: issue.message,
  }));
}

// Validate and replace req.body with Zod-parsed data
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const errors = formatZodIssues(result.error);
      return res.status(400).json({
        success: false,
        message: errors[0]?.message || "Invalid request body",
        errors,
      });
    }

    req.body = result.data;
    return next();
  };
}

// Validate req.query and store parsed output on req.validatedQuery (Express 5 safe)
export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query ?? {});

    if (!result.success) {
      const errors = formatZodIssues(result.error);
      return res.status(400).json({
        success: false,
        message: errors[0]?.message || "Invalid query parameters",
        errors,
      });
    }

    req.validatedQuery = result.data;
    return next();
  };
}
