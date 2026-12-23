import mongoose from "mongoose";
import Doctor from "../../schemas/doctor.schema.js";
import DoctorApplication from "../../schemas/doctorApplication.schema.js";
import {
  sendDoctorApplicationApprovedEmail,
  sendNewDoctorApplicationAdminEmail,
} from "../../emails/doctorApplicationEmails.js";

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

  // Notify all active admin accounts via email (non-blocking if SMTP fails)
  try {
    const db = mongoose.connection.db;
    if (db) {
      const admins = await db
        .collection("user")
        .find({ role: "admin", isBlocked: { $ne: true } })
        .project({ email: 1 })
        .toArray();
      const adminEmails = admins
        .map((admin) => admin.email)
        .filter(Boolean);

      if (adminEmails.length > 0) {
        await sendNewDoctorApplicationAdminEmail({
          adminEmails,
          application,
        });
      }
    }
  } catch (emailError) {
    console.error("Admin notification email error:", emailError.message);
  }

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

// Approve a pending application, create/update Doctor profile, and upgrade role to doctor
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

  const db = mongoose.connection.db;
  if (!db) {
    throw createServiceError(503, "Database connection not ready");
  }

  const applicantEmail = application.email.toLowerCase();
  const userRecord = await db.collection("user").findOne({ email: applicantEmail });
  if (!userRecord) {
    throw createServiceError(404, "Applicant user account no longer exists");
  }

  const doctor = await Doctor.findOneAndUpdate(
    { userId: application.userId },
    {
      $set: {
        userId: application.userId,
        applicationId: application._id,
        name: userRecord.name || application.name,
        email: applicantEmail,
        image: userRecord.image || application.image || "",
        specialization: application.specialization,
        qualification: application.qualification,
        licenseNumber: application.licenseNumber,
        experienceYears: application.experienceYears,
        consultationFee: application.consultationFee,
        chamberAddress: application.chamberAddress,
        bio: application.bio,
      },
      $setOnInsert: {
        availableDays: [],
        timeSlots: [],
        blockedDates: [],
        isAvailable: false,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  await db
    .collection("user")
    .updateOne(
      { email: applicantEmail },
      { $set: { role: "doctor", updatedAt: new Date() } }
    );

  application.status = "Approved";
  application.rejectionReason = "";
  application.reviewedBy = adminUser.id;
  application.reviewedAt = new Date();
  await application.save();

  // Send congratulations email to the newly approved doctor
  try {
    await sendDoctorApplicationApprovedEmail({ application });
  } catch (emailError) {
    console.error("Doctor approval email error:", emailError.message);
  }

  return { application, doctor };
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
