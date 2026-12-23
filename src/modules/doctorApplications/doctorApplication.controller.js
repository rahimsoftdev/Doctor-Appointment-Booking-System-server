import {
  approveDoctorApplicationById,
  createDoctorApplication,
  getAllDoctorApplications,
  getLatestApplicationByUser,
  rejectDoctorApplicationById,
} from "./doctorApplication.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// POST /api/v1/doctor-applications — Submit a Become a Doctor application
export async function submitDoctorApplication(req, res) {
  try {
    const application = await createDoctorApplication(req.user, req.body);
    return res.status(201).json({
      success: true,
      message: "Doctor application submitted successfully",
      application,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to submit doctor application"
    );
  }
}

// GET /api/v1/doctor-applications/me — Fetch current user's latest application
export async function getMyDoctorApplication(req, res) {
  try {
    const application = await getLatestApplicationByUser(req.user.id);
    return res.status(200).json({
      success: true,
      application: application || null,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch your doctor application"
    );
  }
}

// GET /api/v1/doctor-applications — Admin list of all doctor applications
export async function listDoctorApplications(req, res) {
  try {
    const { status, page, limit } = req.validatedQuery || req.query;
    const result = await getAllDoctorApplications({ status, page, limit });
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch doctor applications"
    );
  }
}

// PATCH /api/v1/doctor-applications/:id/approve — Admin approves application
export async function approveDoctorApplication(req, res) {
  try {
    const { application, doctor } = await approveDoctorApplicationById(
      req.params.id,
      req.user
    );
    return res.status(200).json({
      success: true,
      message: "Doctor application approved and doctor profile created",
      application,
      doctor,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to approve doctor application"
    );
  }
}

// PATCH /api/v1/doctor-applications/:id/reject — Admin rejects application
export async function rejectDoctorApplication(req, res) {
  try {
    const application = await rejectDoctorApplicationById(
      req.params.id,
      req.user,
      req.body?.rejectionReason
    );
    return res.status(200).json({
      success: true,
      message: "Doctor application rejected",
      application,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to reject doctor application"
    );
  }
}
