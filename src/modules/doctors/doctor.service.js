import mongoose from "mongoose";
import Doctor from "../../schemas/doctor.schema.js";

const DAY_ORDER = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const JS_DAY_TO_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function createServiceError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

// Public: List available doctors with search, filter, sort, and pagination
export async function listPublicDoctors({
  search = "",
  specialization = "",
  minFee,
  maxFee,
  day,
  sortBy = "createdAt",
  order = "desc",
  page = 1,
  limit = 9,
} = {}) {
  const filter = { isAvailable: true };

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { name: regex },
      { specialization: regex },
      { qualification: regex },
      { chamberAddress: regex },
    ];
  }

  if (specialization && specialization.toLowerCase() !== "all") {
    filter.specialization = new RegExp(`^${escapeRegex(specialization)}$`, "i");
  }

  if (minFee !== undefined || maxFee !== undefined) {
    filter.consultationFee = {};
    if (minFee !== undefined) filter.consultationFee.$gte = minFee;
    if (maxFee !== undefined) filter.consultationFee.$lte = maxFee;
  }

  if (day) {
    filter.availableDays = day;
  }

  const sortOrder = order === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortOrder, _id: -1 };
  const skip = (page - 1) * limit;

  const [doctors, total] = await Promise.all([
    Doctor.find(filter).sort(sort).skip(skip).limit(limit),
    Doctor.countDocuments(filter),
  ]);

  return {
    doctors,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

// Public: Fetch single doctor details and optional slot availability for a date
export async function getPublicDoctorById(doctorId, date) {
  if (!mongoose.Types.ObjectId.isValid(doctorId)) {
    throw createServiceError(400, "Invalid doctor ID");
  }

  const doctor = await Doctor.findOne({ _id: doctorId, isAvailable: true });
  if (!doctor) {
    throw createServiceError(404, "Doctor not found");
  }

  if (!date) {
    return { doctor, availability: null };
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime())) {
    throw createServiceError(400, "Invalid date value");
  }

  const weekday = JS_DAY_TO_SHORT[parsedDate.getUTCDay()];
  const isDayAvailable = doctor.availableDays.includes(weekday);
  const isDateBlocked = doctor.blockedDates.includes(date);

  let bookedSlots = [];
  const db = mongoose.connection.db;
  if (db) {
    const activeAppointments = await db
      .collection("appointments")
      .find({
        doctorId: { $in: [doctor._id, doctor._id.toString()] },
        appointmentDate: date,
        status: { $in: ["Pending", "Paid", "Approved", "Completed"] },
      })
      .project({ timeSlot: 1 })
      .toArray();

    bookedSlots = activeAppointments.map((apt) => apt.timeSlot).filter(Boolean);
  }

  const bookedSet = new Set(bookedSlots);
  const slots =
    isDayAvailable && !isDateBlocked
      ? doctor.timeSlots.map((time) => ({
          time,
          isBooked: bookedSet.has(time),
        }))
      : [];

  return {
    doctor,
    availability: {
      date,
      weekday,
      isDayAvailable,
      isDateBlocked,
      bookedSlots,
      slots,
    },
  };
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
