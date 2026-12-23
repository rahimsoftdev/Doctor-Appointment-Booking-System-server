import {
  getAdminDashboardOverview,
  getDoctorDashboardOverview,
  getPatientDashboardOverview,
} from "./dashboard.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// GET /api/v1/dashboard/admin — Admin real-time dashboard analytics
export async function adminOverview(req, res) {
  try {
    const overview = await getAdminDashboardOverview();
    return res.status(200).json({
      success: true,
      overview,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load admin overview analytics"
    );
  }
}

// GET /api/v1/dashboard/doctor — Doctor real-time dashboard analytics
export async function doctorOverview(req, res) {
  try {
    const overview = await getDoctorDashboardOverview(req.user.id);
    return res.status(200).json({
      success: true,
      overview,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load doctor overview analytics"
    );
  }
}

// GET /api/v1/dashboard/patient — Patient real-time dashboard analytics
export async function patientOverview(req, res) {
  try {
    const overview = await getPatientDashboardOverview(req.user.id);
    return res.status(200).json({
      success: true,
      overview,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to load patient overview analytics"
    );
  }
}
