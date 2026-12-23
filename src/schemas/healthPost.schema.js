import mongoose from "mongoose";

// Mongoose schema for doctor precautionary / health awareness posts
const healthPostSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Doctor profile ID is required"],
      index: true,
    },
    doctorUserId: {
      type: String,
      required: [true, "Doctor user ID is required"],
      trim: true,
      index: true,
    },
    doctorName: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
    },
    doctorSpecialization: {
      type: String,
      default: "",
      trim: true,
    },
    doctorImage: {
      type: String,
      default: "",
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Post title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    image: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Precautionary description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [3000, "Description cannot exceed 3000 characters"],
    },
    possibleDiseases: {
      type: [String],
      required: [true, "At least one possible disease is required"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: "At least one possible disease must be listed",
      },
    },
    remedies: {
      type: [String],
      required: [true, "At least one prevention or remedy is required"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: "At least one prevention or remedy must be listed",
      },
    },
    status: {
      type: String,
      enum: ["approved", "rejected"],
      default: "approved",
      index: true,
    },
    rejectionMessage: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Rejection message cannot exceed 500 characters"],
    },
    reviewedBy: {
      type: String,
      default: "",
      trim: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        return ret;
      },
    },
  }
);

healthPostSchema.index({ status: 1, category: 1, createdAt: -1 });

const HealthPost =
  mongoose.models.HealthPost || mongoose.model("HealthPost", healthPostSchema);

export default HealthPost;
