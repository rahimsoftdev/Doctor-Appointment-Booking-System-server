import { Router } from "express";
import {
  changeUserRole,
  getUsers,
  removeUser,
  toggleUserBlock,
  updateMyProfile,
} from "./user.controller.js";
import {
  listUsersQuerySchema,
  updateMyProfileSchema,
  updateUserBlockSchema,
  updateUserRoleSchema,
} from "./user.validation.js";
import {
  verifyAdmin,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import {
  validateBody,
  validateQuery,
} from "../../middlewares/validate.middleware.js";

const router = Router();

// Authenticated self-profile route (accessible to admin, doctor, patient)
router.put(
  "/me",
  verifyToken,
  validateBody(updateMyProfileSchema),
  updateMyProfile
);

// Admin-only user management routes
router.get("/", verifyToken, verifyAdmin, validateQuery(listUsersQuerySchema), getUsers);
router.patch(
  "/:id/role",
  verifyToken,
  verifyAdmin,
  validateBody(updateUserRoleSchema),
  changeUserRole
);
router.patch(
  "/:id/block",
  verifyToken,
  verifyAdmin,
  validateBody(updateUserBlockSchema),
  toggleUserBlock
);
router.delete("/:id", verifyToken, verifyAdmin, removeUser);

export default router;
