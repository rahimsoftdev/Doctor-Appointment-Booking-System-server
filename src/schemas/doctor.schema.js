import mongoose from "mongoose";

const VALID_DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

// Mongoose schema for Doctors collection (approved doctor profiles & appointment schedules)
const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, "Doctor userId is required"],
      unique: true,
      trim: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DoctorApplication",
      default: null,
    },
    name: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Doctor email is required"],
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
      index: true,
    },
    qualification: {
      type: String,
      required: [true, "Qualification is required"],
      trim: true,
    },
    licenseNumber: {
      type: String,
      required: [true, "BMDC license number is required"],
      trim: true,
    },
    experienceYears: {
      type: Number,
      required: [true, "Experience years is required"],
      min: [0, "Experience years cannot be negative"],
      max: [60, "Experience years cannot exceed 60"],
    },
    consultationFee: {
      type: Number,
      required: [true, "Consultation fee is required"],
      min: [100, "Consultation fee must be at least 100"],
      max: [50000, "Consultation fee cannot exceed 50000"],
      index: true,
    },
    chamberAddress: {
      type: String,
      required: [true, "Chamber address is required"],
      trim: true,
    },
    bio: {
      type: String,
      required: [true, "Short bio is required"],
      trim: true,
    },
    // Schedule fields configured by the doctor in /dashboard/doctor
    availableDays: {
      type: [String],
      enum: VALID_DAYS,
      default: [],
    },
    timeSlots: {
      type: [String],
      default: [],
    },
    blockedDates: {
      type: [String],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: false,
      index: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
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

const Doctor = mongoose.models.Doctor || mongoose.model("Doctor", doctorSchema);

export default Doctor;
