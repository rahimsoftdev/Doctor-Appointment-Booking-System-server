import {
  createDoctorHealthPost,
  deleteDoctorHealthPost,
  getDoctorHealthPostById,
  getPublicHealthPostById,
  listAdminHealthPosts,
  listDoctorHealthPosts,
  listPublicHealthPosts,
  moderateHealthPostStatus,
  updateDoctorHealthPost,
} from "./healthPost.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// GET /api/v1/health-posts — Public approved precautionary posts
export async function getPublicHealthPosts(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await listPublicHealthPosts(query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to fetch health posts");
  }
}

// GET /api/v1/health-posts/:id — Public single approved post details
export async function getHealthPostDetails(req, res) {
  try {
    const post = await getPublicHealthPostById(req.params.id);
    return res.status(200).json({
      success: true,
      post,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch health post details"
    );
  }
}

// POST /api/v1/health-posts — Doctor creates a precautionary post (status: approved)
export async function createHealthPost(req, res) {
  try {
    const post = await createDoctorHealthPost(req.user, req.body);
    return res.status(201).json({
      success: true,
      message: "Health awareness post published successfully",
      post,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to publish health post");
  }
}

// GET /api/v1/health-posts/my — Doctor lists only their own posts
export async function getMyHealthPosts(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await listDoctorHealthPosts(req.user.id, query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to fetch your posts");
  }
}

// GET /api/v1/health-posts/my/:id — Doctor fetches single own post (approved or rejected)
export async function getMyHealthPostById(req, res) {
  try {
    const post = await getDoctorHealthPostById(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      post,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to fetch your post");
  }
}

// PUT /api/v1/health-posts/:id — Doctor updates their own post
export async function updateMyHealthPost(req, res) {
  try {
    const post = await updateDoctorHealthPost(
      req.params.id,
      req.user.id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Health post updated successfully",
      post,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to update health post");
  }
}

// DELETE /api/v1/health-posts/:id — Doctor deletes their own post
export async function deleteMyHealthPost(req, res) {
  try {
    await deleteDoctorHealthPost(req.params.id, req.user.id);
    return res.status(200).json({
      success: true,
      message: "Health post deleted successfully",
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to delete health post");
  }
}

// GET /api/v1/health-posts/admin — Admin lists all posts across doctors
export async function getAdminHealthPosts(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await listAdminHealthPosts(query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch health posts for moderation"
    );
  }
}

// PATCH /api/v1/health-posts/:id/status — Admin approves or rejects a post
export async function updateHealthPostModerationStatus(req, res) {
  try {
    const post = await moderateHealthPostStatus(
      req.params.id,
      req.user,
      req.body
    );
    const actionLabel = post.status === "approved" ? "approved" : "rejected";
    return res.status(200).json({
      success: true,
      message: `Health post ${actionLabel} successfully`,
      post,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update health post status"
    );
  }
}
