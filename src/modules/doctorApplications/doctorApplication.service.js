import mongoose from "mongoose";
import DoctorApplication from "../../schemas/doctorApplication.schema.js";

function createServiceError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Create a new Pending doctor application for a patient account (payload pre-validated by Zod)
export async function createDoctorApplication(user, payload) {
  if (user.role !== "patient") {
    throw createServiceError(
      400,
      "Only patient accounts can apply to become a doctor"
    );
  }

  const existingPending = await DoctorApplication.findOne({
    userId: user.id,
    status: "Pending",
  });

  if (existingPending) {
    throw createServiceError(
      409,
      "You already have a pending doctor application under review"
    );
  }

  const application = await DoctorApplication.create({
    userId: user.id,
    name: user.name,
    email: user.email,
    image: user.image || "",
    specialization: payload.specialization,
    qualification: payload.qualification,
    licenseNumber: payload.licenseNumber,
    experienceYears: payload.experienceYears,
    consultationFee: payload.consultationFee,
    chamberAddress: payload.chamberAddress,
    bio: payload.bio,
    status: "Pending",
  });

  return application;
}

// Get the authenticated user's most recent doctor application
export async function getLatestApplicationByUser(userId) {
  return DoctorApplication.findOne({ userId }).sort({ createdAt: -1 });
}

// List doctor applications for Admin with optional status filter and pagination
export async function getAllDoctorApplications({
  status,
  page = 1,
  limit = 20,
} = {}) {
  const filter = {};
  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    DoctorApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    DoctorApplication.countDocuments(filter),
  ]);

  return {
    applications,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

// Approve a pending application and upgrade the applicant's role to doctor
export async function approveDoctorApplicationById(applicationId, adminUser) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw createServiceError(400, "Invalid application ID");
  }

  const application = await DoctorApplication.findById(applicationId);
  if (!application) {
    throw createServiceError(404, "Doctor application not found");
  }

  if (application.status !== "Pending") {
    throw createServiceError(
      400,
      `Application has already been ${application.status.toLowerCase()}`
    );
  }

  application.status = "Approved";
  application.rejectionReason = "";
  application.reviewedBy = adminUser.id;
  application.reviewedAt = new Date();
  await application.save();

  const db = mongoose.connection.db;
  if (!db) {
    throw createServiceError(503, "Database connection not ready");
  }

  await db
    .collection("user")
    .updateOne(
      { email: application.email.toLowerCase() },
      { $set: { role: "doctor", updatedAt: new Date() } }
    );

  return application;
}

// Reject a pending application with an optional reason
export async function rejectDoctorApplicationById(
  applicationId,
  adminUser,
  rejectionReason = ""
) {
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    throw createServiceError(400, "Invalid application ID");
  }

  const application = await DoctorApplication.findById(applicationId);
  if (!application) {
    throw createServiceError(404, "Doctor application not found");
  }

  if (application.status !== "Pending") {
    throw createServiceError(
      400,
      `Application has already been ${application.status.toLowerCase()}`
    );
  }

  application.status = "Rejected";
  application.rejectionReason = rejectionReason;
  application.reviewedBy = adminUser.id;
  application.reviewedAt = new Date();
  await application.save();

  return application;
}
