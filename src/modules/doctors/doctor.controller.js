import {
  getDoctorProfileByUserId,
  getPublicDoctorById,
  listPublicDoctors,
  updateMyDoctorProfileAndSchedule,
} from "./doctor.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// GET /api/v1/doctors — Public doctor directory with search, filter, sort, pagination
export async function getDoctors(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await listPublicDoctors(query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(res, error, "Failed to fetch doctors");
  }
}

// GET /api/v1/doctors/:id — Public single doctor details & optional date slot availability
export async function getDoctorById(req, res) {
  try {
    const { date } = req.validatedQuery || req.query;
    const result = await getPublicDoctorById(req.params.id, date);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch doctor details"
    );
  }
}

// GET /api/v1/doctors/me — Fetch authenticated doctor's own profile & schedule
export async function getMyDoctorProfile(req, res) {
  try {
    const doctor = await getDoctorProfileByUserId(req.user.id);
    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch doctor profile"
    );
  }
}

// PUT /api/v1/doctors/me — Update authenticated doctor's schedule & profile
export async function updateMyDoctorProfile(req, res) {
  try {
    const doctor = await updateMyDoctorProfileAndSchedule(
      req.user.id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: "Doctor schedule and profile updated successfully",
      doctor,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update doctor schedule and profile"
    );
  }
}
