import mongoose from "mongoose";

// Mongoose schema for Appointments collection (created after verified payment)
const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: [true, "Patient ID is required"],
      trim: true,
      index: true,
    },
    patientName: {
      type: String,
      required: [true, "Patient name is required"],
      trim: true,
    },
    patientEmail: {
      type: String,
      required: [true, "Patient email is required"],
      lowercase: true,
      trim: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Doctor ID is required"],
    },
    doctorUserId: {
      type: String,
      required: [true, "Doctor userId is required"],
      trim: true,
      index: true,
    },
    doctorName: {
      type: String,
      required: [true, "Doctor name is required"],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      trim: true,
    },
    chamberAddress: {
      type: String,
      default: "",
      trim: true,
    },
    appointmentDate: {
      type: String,
      required: [true, "Appointment date is required"],
      trim: true,
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      trim: true,
    },
    symptoms: {
      type: String,
      required: [true, "Symptoms or reason is required"],
      trim: true,
      minlength: [5, "Symptoms must be at least 5 characters"],
      maxlength: [500, "Symptoms cannot exceed 500 characters"],
    },
    fee: {
      type: Number,
      required: [true, "Consultation fee is required"],
      min: 0,
    },
    status: {
      type: String,
      enum: ["Pending", "Paid", "Approved", "Completed", "Cancelled"],
      default: "Paid",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Paid", "Failed"],
      default: "Paid",
    },
    transactionId: {
      type: String,
      required: [true, "Transaction ID is required"],
      unique: true,
      trim: true,
    },
    statusReason: {
      type: String,
      trim: true,
      default: "",
    },
    suggestedDate: {
      type: String,
      trim: true,
      default: "",
    },
    rescheduledFrom: {
      date: { type: String, default: "" },
      timeSlot: { type: String, default: "" },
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

// Prevent double booking for the same doctor, date, and active time slot
appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["Pending", "Paid", "Approved", "Completed"] },
    },
  }
);

const Appointment =
  mongoose.models.Appointment ||
  mongoose.model("Appointment", appointmentSchema);

export default Appointment;
