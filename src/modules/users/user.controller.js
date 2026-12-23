import {
  deleteUserByAdmin,
  listAllUsers,
  updateMyProfileByUser,
  updateUserBlockByAdmin,
  updateUserRoleByAdmin,
} from "./user.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// GET /api/v1/users — Admin list of all users
export async function getUsers(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await listAllUsers(query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to fetch users");
  }
}

// PATCH /api/v1/users/:id/role — Admin updates a user's role
export async function changeUserRole(req, res) {
  try {
    const user = await updateUserRoleByAdmin(
      req.params.id,
      req.body.role,
      req.user
    );
    return res.status(200).json({
      success: true,
      message: `User role updated to ${user.role}`,
      user,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to update user role");
  }
}

// PATCH /api/v1/users/:id/block — Admin blocks or unblocks a user
export async function toggleUserBlock(req, res) {
  try {
    const user = await updateUserBlockByAdmin(
      req.params.id,
      req.body.isBlocked,
      req.user
    );
    return res.status(200).json({
      success: true,
      message: user.isBlocked
        ? "User account has been blocked"
        : "User account has been unblocked",
      user,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update user block status"
    );
  }
}

// DELETE /api/v1/users/:id — Admin deletes a user account
export async function removeUser(req, res) {
  try {
    const user = await deleteUserByAdmin(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
      user,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to delete user");
  }
}

// PUT /api/v1/users/me — Authenticated user (admin/doctor/patient) updates own profile
export async function updateMyProfile(req, res) {
  try {
    const user = await updateMyProfileByUser(req.user, req.body);
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to update profile");
  }
}
