import mongoose from "mongoose";
import Doctor from "../../schemas/doctor.schema.js";
import HealthPost from "../../schemas/healthPost.schema.js";

function createServiceError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getDb() {
  const db = mongoose.connection.db;
  if (!db) {
    throw createServiceError(503, "Database connection not ready");
  }
  return db;
}

function buildUserLookupFilter(userIdParam) {
  const conditions = [{ id: userIdParam }];
  if (mongoose.Types.ObjectId.isValid(userIdParam)) {
    conditions.push({ _id: new mongoose.Types.ObjectId(userIdParam) });
  }
  return conditions.length === 1 ? conditions[0] : { $or: conditions };
}

function formatAdminUser(user) {
  return {
    id: user.id || user._id?.toString(),
    _id: user._id?.toString(),
    name: user.name || "Unnamed User",
    email: user.email,
    image: user.image || "",
    phone: user.phone || "",
    address: user.address || "",
    role: user.role || "patient",
    isBlocked: Boolean(user.isBlocked),
    createdAt: user.createdAt || null,
  };
}

// Admin: list all users with search, role/status filters, and pagination
export async function listAllUsers({
  search = "",
  role,
  status,
  page = 1,
  limit = 10,
} = {}) {
  const db = getDb();
  const usersCollection = db.collection("user");

  const filter = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }
  if (role) {
    filter.role = role;
  }
  if (status === "blocked") {
    filter.isBlocked = true;
  } else if (status === "active") {
    filter.isBlocked = { $ne: true };
  }

  const skip = (page - 1) * limit;

  const [rawUsers, total] = await Promise.all([
    usersCollection
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    usersCollection.countDocuments(filter),
  ]);

  return {
    users: rawUsers.map(formatAdminUser),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

// Admin: change a user's role (patient | doctor | admin)
export async function updateUserRoleByAdmin(targetUserId, newRole, adminUser) {
  const db = getDb();
  const usersCollection = db.collection("user");
  const lookup = buildUserLookupFilter(targetUserId);

  const targetUser = await usersCollection.findOne(lookup);
  if (!targetUser) {
    throw createServiceError(404, "User not found");
  }

  if (
    targetUser.email?.toLowerCase() === adminUser.email?.toLowerCase()
  ) {
    throw createServiceError(400, "You cannot change your own role");
  }

  await usersCollection.updateOne(
    { _id: targetUser._id },
    { $set: { role: newRole, updatedAt: new Date() } }
  );

  const targetEmail = targetUser.email?.toLowerCase();
  const targetId = targetUser.id || targetUser._id?.toString();

  if (newRole !== "doctor") {
    await Doctor.updateMany(
      { $or: [{ userId: targetId }, { email: targetEmail }] },
      { $set: { isAvailable: false } }
    );
  } else {
    const existingDoctor = await Doctor.findOne({
      $or: [{ userId: targetId }, { email: targetEmail }],
    });
    if (!existingDoctor && targetEmail) {
      await Doctor.create({
        userId: targetId,
        name: targetUser.name || "Doctor",
        email: targetEmail,
        image: targetUser.image || "",
        specialization: "Medicine",
        qualification: "MBBS",
        licenseNumber: `ADMIN-${targetId.slice(-6).toUpperCase()}`,
        experienceYears: 0,
        consultationFee: 500,
        chamberAddress: targetUser.address || "Chamber address pending",
        bio: "Specialist profile promoted by platform administrator.",
        availableDays: [],
        timeSlots: [],
        blockedDates: [],
        isAvailable: false,
      });
    }
  }

  const updated = await usersCollection.findOne({ _id: targetUser._id });
  return formatAdminUser(updated);
}

// Admin: block or unblock a user account
export async function updateUserBlockByAdmin(
  targetUserId,
  isBlocked,
  adminUser
) {
  const db = getDb();
  const usersCollection = db.collection("user");
  const lookup = buildUserLookupFilter(targetUserId);

  const targetUser = await usersCollection.findOne(lookup);
  if (!targetUser) {
    throw createServiceError(404, "User not found");
  }

  if (
    targetUser.email?.toLowerCase() === adminUser.email?.toLowerCase()
  ) {
    throw createServiceError(400, "You cannot block your own account");
  }

  await usersCollection.updateOne(
    { _id: targetUser._id },
    { $set: { isBlocked: Boolean(isBlocked), updatedAt: new Date() } }
  );

  // Hide doctor from public directory if blocked
  if (isBlocked) {
    const targetEmail = targetUser.email?.toLowerCase();
    const targetId = targetUser.id || targetUser._id?.toString();
    await Doctor.updateMany(
      { $or: [{ userId: targetId }, { email: targetEmail }] },
      { $set: { isAvailable: false } }
    );
  }

  const updated = await usersCollection.findOne({ _id: targetUser._id });
  return formatAdminUser(updated);
}

// Admin: delete a user account (excluding self)
export async function deleteUserByAdmin(targetUserId, adminUser) {
  const db = getDb();
  const usersCollection = db.collection("user");
  const lookup = buildUserLookupFilter(targetUserId);

  const targetUser = await usersCollection.findOne(lookup);
  if (!targetUser) {
    throw createServiceError(404, "User not found");
  }

  if (
    targetUser.email?.toLowerCase() === adminUser.email?.toLowerCase()
  ) {
    throw createServiceError(400, "You cannot delete your own account");
  }

  const targetEmail = targetUser.email?.toLowerCase();
  const targetId = targetUser.id || targetUser._id?.toString();

  await Promise.all([
    usersCollection.deleteOne({ _id: targetUser._id }),
    Doctor.deleteMany({ $or: [{ userId: targetId }, { email: targetEmail }] }),
  ]);

  return formatAdminUser(targetUser);
}

// Authenticated user (admin/doctor/patient): update own profile
export async function updateMyProfileByUser(currentUser, payload) {
  const db = getDb();
  const usersCollection = db.collection("user");

  const userDoc = await usersCollection.findOne({
    email: currentUser.email?.toLowerCase(),
  });

  if (!userDoc) {
    throw createServiceError(404, "User account not found");
  }

  const updates = {
    name: payload.name.trim(),
    phone: payload.phone?.trim() || "",
    address: payload.address?.trim() || "",
    image: payload.image?.trim() || "",
    updatedAt: new Date(),
  };

  await usersCollection.updateOne({ _id: userDoc._id }, { $set: updates });

  const userId = userDoc.id || userDoc._id?.toString();
  const userEmail = userDoc.email?.toLowerCase();

  // Keep doctor directory and authored health posts synchronized when a doctor updates name/photo
  if ((userDoc.role || currentUser.role) === "doctor") {
    await Promise.all([
      Doctor.updateMany(
        { $or: [{ userId }, { email: userEmail }] },
        { $set: { name: updates.name, image: updates.image } }
      ),
      HealthPost.updateMany(
        { doctorUserId: userId },
        { $set: { doctorName: updates.name, doctorImage: updates.image } }
      ),
    ]);
  }

  const updated = await usersCollection.findOne({ _id: userDoc._id });
  return formatAdminUser(updated);
}
