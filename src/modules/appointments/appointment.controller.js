import {
  getAllAppointments,
  getDoctorAppointments,
  getPatientAppointments,
  performDoctorAppointmentAction,
} from "./appointment.service.js";

function handleControllerError(res, error, fallbackMessage) {
  const statusCode = error?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: error?.message || fallbackMessage,
  });
}

// GET /api/v1/appointments/my — Patient's own appointments
export async function listMyAppointments(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await getPatientAppointments(req.user.id, query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch your appointments"
    );
  }
}

// GET /api/v1/appointments/doctor — Doctor's own appointments
export async function listDoctorAppointments(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await getDoctorAppointments(req.user.id, query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch doctor appointments"
    );
  }
}

// GET /api/v1/appointments — Admin list of all appointments
export async function listAllAppointments(req, res) {
  try {
    const query = req.validatedQuery || req.query;
    const result = await getAllAppointments(query);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to fetch all appointments"
    );
  }
}

// PATCH /api/v1/appointments/:id/doctor-action — Doctor approve, complete, reschedule, or cancel
export async function handleDoctorAppointmentAction(req, res) {
  try {
    const appointment = await performDoctorAppointmentAction(
      req.params.id,
      req.user.id,
      req.body
    );

    const actionMessages = {
      approve: "Appointment approved successfully",
      complete: "Appointment marked as completed",
      reschedule: "Appointment rescheduled to the new date",
      cancel: "Appointment cancelled with reason",
    };

    return res.status(200).json({
      success: true,
      message: actionMessages[req.body.action] || "Appointment updated",
      appointment,
    });
  } catch (error) {
    return handleControllerError(
      res,
      error,
      "Failed to update appointment"
    );
  }
}
