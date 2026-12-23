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

  const existingBooking = await Appointment.findOne({
    doctorId: doctor._id,
    appointmentDate,
    timeSlot: normalizedSlot,
    status: { $in: ["Pending", "Paid", "Approved", "Completed"] },
  });

  if (existingBooking) {
    throw createServiceError(
      409,
      "This time slot is already booked. Please choose another slot."
    );
  }

  return { doctor, timeSlot: normalizedSlot };
}
