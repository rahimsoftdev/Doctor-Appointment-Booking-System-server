import mongoose from "mongoose";
import Appointment from "../../schemas/appointment.schema.js";
import Doctor from "../../schemas/doctor.schema.js";

const JS_DAY_TO_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function createServiceError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getLocalTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeTimeSlot(slot) {
  const match = String(slot || "")
    .trim()
    .match(/^(0?[1-9]|1[0-2]):([0-5][0-9])\s?(AM|PM)$/i);
  if (!match) return String(slot || "").trim();

  const hours = match[1].padStart(2, "0");
  const minutes = match[2];
  const period = match[3].toUpperCase();
  return `${hours}:${minutes} ${period}`;
}

// Validate doctor availability, date, time slot, and prevent double booking
export async function validateBookableSlot({
  doctorId,
  appointmentDate,
  timeSlot,
  excludeAppointmentId = null,
}) {
  if (!mongoose.Types.ObjectId.isValid(doctorId)) {
    throw createServiceError(400, "Invalid doctor ID");
  }

  const doctor = await Doctor.findOne({ _id: doctorId, isAvailable: true });
  if (!doctor) {
    throw createServiceError(
      404,
      "Doctor not found or not currently accepting bookings"
    );
  }

  const today = getLocalTodayDateString();
  if (appointmentDate < today) {
    throw createServiceError(400, "Appointment date cannot be in the past");
  }

  const parsedDate = new Date(`${appointmentDate}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    throw createServiceError(400, "Invalid appointment date");
  }

  if (doctor.blockedDates.includes(appointmentDate)) {
    throw createServiceError(
      400,
      "Doctor is unavailable on this selected off date"
    );
  }

  const weekday = JS_DAY_TO_SHORT[parsedDate.getUTCDay()];
  if (!doctor.availableDays.includes(weekday)) {
    throw createServiceError(
      400,
      `Doctor does not consult on ${weekday}. Available days: ${doctor.availableDays.join(", ")}`
    );
  }

  const normalizedSlot = normalizeTimeSlot(timeSlot);
  if (!doctor.timeSlots.includes(normalizedSlot)) {
    throw createServiceError(
      400,
      "Selected time slot is not part of this doctor's schedule"
    );
  }

  const conflictFilter = {
    doctorId: doctor._id,
    appointmentDate,
    timeSlot: normalizedSlot,
    status: { $in: ["Pending", "Paid", "Approved", "Completed"] },
  };
  if (excludeAppointmentId) {
    conflictFilter._id = { $ne: excludeAppointmentId };
  }

  const existingBooking = await Appointment.findOne(conflictFilter);
  if (existingBooking) {
    throw createServiceError(
      409,
      "This time slot is already booked. Please choose another slot."
    );
  }

  return { doctor, timeSlot: normalizedSlot };
}

async function queryPaginatedAppointments(filter, { status, page = 1, limit = 10 }) {
  const finalFilter = { ...filter };
  if (status) {
    finalFilter.status = status;
  }

  const skip = (page - 1) * limit;

  const [appointments, total] = await Promise.all([
    Appointment.find(finalFilter)
      .sort({ appointmentDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Appointment.countDocuments(finalFilter),
  ]);

  return {
    appointments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

// Patient: fetch only the signed-in patient's appointments
export async function getPatientAppointments(patientId, query) {
  return queryPaginatedAppointments({ patientId }, query);
}

// Doctor: fetch only appointments belonging to the signed-in doctor
export async function getDoctorAppointments(doctorUserId, query) {
  return queryPaginatedAppointments({ doctorUserId }, query);
}

// Admin: fetch all appointments across the platform
export async function getAllAppointments(query) {
  return queryPaginatedAppointments({}, query);
}

// Doctor: approve, complete, reschedule (change date + reason), or cancel with reason
export async function performDoctorAppointmentAction(
  appointmentId,
  doctorUserId,
  payload
) {
  if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
    throw createServiceError(400, "Invalid appointment ID");
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw createServiceError(404, "Appointment not found");
  }

  if (appointment.doctorUserId !== doctorUserId) {
    throw createServiceError(
      403,
      "Forbidden: You can only manage your own appointments"
    );
  }

  const { action, reason, newDate, newTimeSlot, suggestedDate } = payload;

  if (action === "approve") {
    if (!["Paid", "Pending"].includes(appointment.status)) {
      throw createServiceError(
        400,
        `Cannot approve an appointment with status ${appointment.status}`
      );
    }
    appointment.status = "Approved";
    await appointment.save();
    return appointment;
  }

  if (action === "complete") {
    if (!["Approved", "Paid"].includes(appointment.status)) {
      throw createServiceError(
        400,
        `Cannot complete an appointment with status ${appointment.status}`
      );
    }
    appointment.status = "Completed";
    await appointment.save();
    return appointment;
  }

  if (["Completed", "Cancelled"].includes(appointment.status)) {
    throw createServiceError(
      400,
      `Cannot modify an appointment that is already ${appointment.status.toLowerCase()}`
    );
  }

  if (action === "reschedule") {
    const normalizedTargetSlot = normalizeTimeSlot(newTimeSlot);
    if (
      appointment.appointmentDate === newDate &&
      appointment.timeSlot === normalizedTargetSlot
    ) {
      throw createServiceError(
        400,
        "Please pick a different date or time slot to reschedule"
      );
    }

    const { timeSlot: validatedSlot } = await validateBookableSlot({
      doctorId: appointment.doctorId.toString(),
      appointmentDate: newDate,
      timeSlot: normalizedTargetSlot,
      excludeAppointmentId: appointment._id,
    });

    appointment.rescheduledFrom = {
      date: appointment.appointmentDate,
      timeSlot: appointment.timeSlot,
    };
    appointment.appointmentDate = newDate;
    appointment.timeSlot = validatedSlot;
    appointment.statusReason = reason;
    appointment.suggestedDate = "";
    appointment.status = "Approved";
    await appointment.save();
    return appointment;
  }

  // action === "cancel"
  appointment.status = "Cancelled";
  appointment.statusReason = reason;
  appointment.suggestedDate = suggestedDate || "";
  await appointment.save();
  return appointment;
}
