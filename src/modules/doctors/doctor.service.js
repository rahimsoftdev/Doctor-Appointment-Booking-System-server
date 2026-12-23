import Doctor from "../../schemas/doctor.schema.js";

const DAY_ORDER = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

function createServiceError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Normalize "10:00 am" / "9:30PM" -> "10:00 AM" / "09:30 PM"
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

// Fetch the authenticated doctor's own profile & schedule
export async function getDoctorProfileByUserId(userId) {
  const doctor = await Doctor.findOne({ userId });
  if (!doctor) {
    throw createServiceError(
      404,
      "Doctor profile not found. Your application must be approved first."
    );
  }

  return doctor;
}

// Update authenticated doctor's schedule & profile fields
export async function updateMyDoctorProfileAndSchedule(userId, payload) {
  const doctor = await Doctor.findOne({ userId });
  if (!doctor) {
    throw createServiceError(
      404,
      "Doctor profile not found. Your application must be approved first."
    );
  }

  if (Array.isArray(payload.availableDays)) {
    const uniqueDays = new Set(payload.availableDays);
    doctor.availableDays = DAY_ORDER.filter((day) => uniqueDays.has(day));
  }

  if (Array.isArray(payload.timeSlots)) {
    const normalized = payload.timeSlots.map(normalizeTimeSlot);
    doctor.timeSlots = Array.from(new Set(normalized));
  }

  if (Array.isArray(payload.blockedDates)) {
    doctor.blockedDates = Array.from(new Set(payload.blockedDates)).sort();
  }

  if (payload.consultationFee !== undefined) {
    doctor.consultationFee = payload.consultationFee;
  }

  if (payload.chamberAddress !== undefined) {
    doctor.chamberAddress = payload.chamberAddress;
  }

  if (payload.bio !== undefined) {
    doctor.bio = payload.bio;
  }

  const hasSchedule =
    doctor.availableDays.length > 0 && doctor.timeSlots.length > 0;

  if (!hasSchedule) {
    doctor.isAvailable = false;
  } else if (typeof payload.isAvailable === "boolean") {
    doctor.isAvailable = payload.isAvailable;
  } else {
    doctor.isAvailable = true;
  }

  await doctor.save();
  return doctor;
}
