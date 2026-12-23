import { Router } from "express";
import {
  createHealthPost,
  deleteMyHealthPost,
  getAdminHealthPosts,
  getHealthPostDetails,
  getMyHealthPostById,
  getMyHealthPosts,
  getPublicHealthPosts,
  updateHealthPostModerationStatus,
  updateMyHealthPost,
} from "./healthPost.controller.js";
import {
  createHealthPostSchema,
  listHealthPostsQuerySchema,
  moderateHealthPostStatusSchema,
  updateHealthPostSchema,
} from "./healthPost.validation.js";
import {
  verifyAdmin,
  verifyDoctor,
  verifyToken,
} from "../../middlewares/auth.middleware.js";
import {
  validateBody,
  validateQuery,
} from "../../middlewares/validate.middleware.js";

const router = Router();

// Public approved listing
router.get(
  "/",
  validateQuery(listHealthPostsQuerySchema),
  getPublicHealthPosts
);

// Doctor-scoped & Admin-scoped list routes (must stay above /:id)
router.get(
  "/my",
  verifyToken,
  verifyDoctor,
  validateQuery(listHealthPostsQuerySchema),
  getMyHealthPosts
);

router.get("/my/:id", verifyToken, verifyDoctor, getMyHealthPostById);

router.get(
  "/admin",
  verifyToken,
  verifyAdmin,
  validateQuery(listHealthPostsQuerySchema),
  getAdminHealthPosts
);

// Doctor CRUD routes
router.post(
  "/",
  verifyToken,
  verifyDoctor,
  validateBody(createHealthPostSchema),
  createHealthPost
);

router.put(
  "/:id",
  verifyToken,
  verifyDoctor,
  validateBody(updateHealthPostSchema),
  updateMyHealthPost
);

router.delete("/:id", verifyToken, verifyDoctor, deleteMyHealthPost);

// Admin moderation route (approve / reject with message)
router.patch(
  "/:id/status",
  verifyToken,
  verifyAdmin,
  validateBody(moderateHealthPostStatusSchema),
  updateHealthPostModerationStatus
);

// Public single approved post details
router.get("/:id", getHealthPostDetails);

export default router;
