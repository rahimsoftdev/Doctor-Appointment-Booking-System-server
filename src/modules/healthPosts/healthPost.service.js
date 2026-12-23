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

function buildSearchFilter(search) {
  if (!search) return null;
  const regex = new RegExp(escapeRegex(search), "i");
  return [
    { title: regex },
    { description: regex },
    { category: regex },
    { doctorName: regex },
    { possibleDiseases: regex },
    { remedies: regex },
  ];
}

async function queryPaginatedHealthPosts(
  baseFilter,
  { search = "", category = "", sortBy = "createdAt", order = "desc", page = 1, limit = 9 }
) {
  const filter = { ...baseFilter };

  if (category && category.toLowerCase() !== "all") {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  const orConditions = buildSearchFilter(search);
  if (orConditions) {
    filter.$or = orConditions;
  }

  const sortOrder = order === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortOrder, _id: -1 };
  const skip = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    HealthPost.find(filter).sort(sort).skip(skip).limit(limit),
    HealthPost.countDocuments(filter),
  ]);

  return {
    posts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

// Public: List only approved precautionary posts
export async function listPublicHealthPosts(query = {}) {
  return queryPaginatedHealthPosts({ status: "approved" }, query);
}

// Public: Get single approved post details
export async function getPublicHealthPostById(postId) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw createServiceError(400, "Invalid health post ID");
  }

  const post = await HealthPost.findOne({ _id: postId, status: "approved" });
  if (!post) {
    throw createServiceError(404, "Health post not found");
  }

  return post;
}

// Doctor: Create a new precautionary post (defaults to approved immediately)
export async function createDoctorHealthPost(user, payload) {
  const doctor = await Doctor.findOne({ userId: user.id });
  if (!doctor) {
    throw createServiceError(
      404,
      "Doctor profile not found. Complete your doctor profile first."
    );
  }

  const post = await HealthPost.create({
    doctorId: doctor._id,
    doctorUserId: user.id,
    doctorName: doctor.name || user.name,
    doctorSpecialization: doctor.specialization || "",
    doctorImage: doctor.image || user.image || "",
    title: payload.title,
    image: payload.image || "",
    category: payload.category,
    description: payload.description,
    possibleDiseases: payload.possibleDiseases,
    remedies: payload.remedies,
    status: "approved",
    rejectionMessage: "",
  });

  return post;
}

// Doctor: List only posts authored by the signed-in doctor (approved + rejected)
export async function listDoctorHealthPosts(doctorUserId, query = {}) {
  const baseFilter = { doctorUserId };
  if (query.status) {
    baseFilter.status = query.status;
  }

  const [result, approvedCount, rejectedCount] = await Promise.all([
    queryPaginatedHealthPosts(baseFilter, query),
    HealthPost.countDocuments({ doctorUserId, status: "approved" }),
    HealthPost.countDocuments({ doctorUserId, status: "rejected" }),
  ]);

  return {
    ...result,
    counts: {
      all: approvedCount + rejectedCount,
      approved: approvedCount,
      rejected: rejectedCount,
    },
  };
}

// Doctor: Get a single own post (approved or rejected) for editing
export async function getDoctorHealthPostById(postId, doctorUserId) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw createServiceError(400, "Invalid health post ID");
  }

  const post = await HealthPost.findById(postId);
  if (!post) {
    throw createServiceError(404, "Health post not found");
  }

  if (post.doctorUserId !== doctorUserId) {
    throw createServiceError(
      403,
      "Forbidden: You can only view or edit your own health posts"
    );
  }

  return post;
}

// Doctor: Update own precautionary post (server-enforced ownership)
export async function updateDoctorHealthPost(postId, doctorUserId, payload) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw createServiceError(400, "Invalid health post ID");
  }

  const post = await HealthPost.findById(postId);
  if (!post) {
    throw createServiceError(404, "Health post not found");
  }

  if (post.doctorUserId !== doctorUserId) {
    throw createServiceError(
      403,
      "Forbidden: You can only update your own health posts"
    );
  }

  const editableFields = [
    "title",
    "image",
    "category",
    "description",
    "possibleDiseases",
    "remedies",
  ];

  editableFields.forEach((field) => {
    if (payload[field] !== undefined) {
      post[field] = payload[field];
    }
  });

  await post.save();
  return post;
}

// Doctor: Delete own precautionary post (server-enforced ownership)
export async function deleteDoctorHealthPost(postId, doctorUserId) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw createServiceError(400, "Invalid health post ID");
  }

  const post = await HealthPost.findById(postId);
  if (!post) {
    throw createServiceError(404, "Health post not found");
  }

  if (post.doctorUserId !== doctorUserId) {
    throw createServiceError(
      403,
      "Forbidden: You can only delete your own health posts"
    );
  }

  await post.deleteOne();
  return { id: postId };
}

// Admin: List all precautionary posts across all doctors
export async function listAdminHealthPosts(query = {}) {
  const baseFilter = {};
  if (query.status) {
    baseFilter.status = query.status;
  }

  const [result, approvedCount, rejectedCount] = await Promise.all([
    queryPaginatedHealthPosts(baseFilter, query),
    HealthPost.countDocuments({ status: "approved" }),
    HealthPost.countDocuments({ status: "rejected" }),
  ]);

  return {
    ...result,
    counts: {
      all: approvedCount + rejectedCount,
      approved: approvedCount,
      rejected: rejectedCount,
    },
  };
}

// Admin: Approve or reject any post (rejection requires message)
export async function moderateHealthPostStatus(postId, adminUser, payload) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw createServiceError(400, "Invalid health post ID");
  }

  const post = await HealthPost.findById(postId);
  if (!post) {
    throw createServiceError(404, "Health post not found");
  }

  post.status = payload.status;
  post.rejectionMessage =
    payload.status === "rejected" ? payload.rejectionMessage.trim() : "";
  post.reviewedBy = adminUser?.email || adminUser?.name || "admin";
  post.reviewedAt = new Date();

  await post.save();
  return post;
}
