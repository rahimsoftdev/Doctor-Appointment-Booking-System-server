import mongoose from "mongoose";

// Mongoose schema for DoctorApplications collection (Patient -> Doctor onboarding)
const doctorApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, "Applicant userId is required"],
      trim: true,
    },
    name: {
      type: String,
      required: [true, "Applicant name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Applicant email is required"],
      lowercase: true,
      trim: true,
    },
    image: {
      type: String,
      default: "",
    },
    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      trim: true,
    },
    qualification: {
      type: String,
      required: [true, "Qualification is required"],
      trim: true,
      minlength: [3, "Qualification must be at least 3 characters"],
      maxlength: [120, "Qualification cannot exceed 120 characters"],
    },
    licenseNumber: {
      type: String,
      required: [true, "BMDC license number is required"],
      trim: true,
      minlength: [4, "BMDC license number must be at least 4 characters"],
      maxlength: [40, "BMDC license number cannot exceed 40 characters"],
    },
    experienceYears: {
      type: Number,
      required: [true, "Experience years is required"],
      min: [0, "Experience cannot be negative"],
      max: [60, "Experience cannot exceed 60 years"],
    },
    consultationFee: {
      type: Number,
      required: [true, "Consultation fee is required"],
      min: [100, "Consultation fee must be at least 100"],
      max: [50000, "Consultation fee cannot exceed 50000"],
    },
    chamberAddress: {
      type: String,
      required: [true, "Chamber address is required"],
      trim: true,
      minlength: [6, "Chamber address must be at least 6 characters"],
      maxlength: [200, "Chamber address cannot exceed 200 characters"],
    },
    bio: {
      type: String,
      required: [true, "Short bio is required"],
      trim: true,
      minlength: [20, "Bio must be at least 20 characters"],
      maxlength: [500, "Bio cannot exceed 500 characters"],
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedBy: {
      type: String,
      default: "",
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

// Prevent a user from holding multiple concurrent Pending applications
doctorApplicationSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: "Pending" } }
);

const DoctorApplication =
  mongoose.models.DoctorApplication ||
  mongoose.model("DoctorApplication", doctorApplicationSchema);

export default DoctorApplication;
