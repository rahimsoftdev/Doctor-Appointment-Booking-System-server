import mongoose from "mongoose";
import Appointment from "../../schemas/appointment.schema.js";
import Doctor from "../../schemas/doctor.schema.js";
import DoctorApplication from "../../schemas/doctorApplication.schema.js";
import HealthPost from "../../schemas/healthPost.schema.js";
import Payment from "../../schemas/payment.schema.js";

const APPOINTMENT_STATUSES = [
  "Pending",
  "Paid",
  "Approved",
  "Completed",
  "Cancelled",
];

function getLocalTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLastSixMonthBuckets() {
  const buckets = [];
  const now = new Date();

  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleDateString("en-US", {
      month: "short",
      year: "2-digit",
    });
    buckets.push({ key, month: label });
  }

  return buckets;
}

function buildStatusChart(groupedStatuses) {
  const map = new Map(
    groupedStatuses.map((item) => [item._id, item.count || 0])
  );
  return APPOINTMENT_STATUSES.map((status) => ({
    status,
    count: map.get(status) || 0,
  }));
}

function buildMonthlySeries(buckets, appointmentRows, paymentRows, metricKey) {
  const aptMap = new Map(appointmentRows.map((r) => [r._id, r.count || 0]));
  const payMap = new Map(paymentRows.map((r) => [r._id, r.total || 0]));

  return buckets.map((b) => ({
    month: b.month,
    appointments: aptMap.get(b.key) || 0,
    [metricKey]: payMap.get(b.key) || 0,
  }));
}

async function aggregateAppointmentStatuses(matchFilter) {
  return Appointment.aggregate([
    { $match: matchFilter },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
}

async function aggregateMonthlyAppointments(matchFilter, startDate) {
  return Appointment.aggregate([
    { $match: { ...matchFilter, createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
  ]);
}

async function aggregateMonthlyPayments(matchFilter, startDate) {
  return Payment.aggregate([
    {
      $match: {
        ...matchFilter,
        status: "Paid",
        createdAt: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        total: { $sum: "$amount" },
      },
    },
  ]);
}

// Admin Overview: platform-wide real DB metrics, charts, and recent activity
export async function getAdminDashboardOverview() {
  const db = mongoose.connection.db;
  const usersCollection = db ? db.collection("user") : null;
  const buckets = getLastSixMonthBuckets();
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalUsers,
    totalDoctors,
    pendingApplications,
    totalAppointments,
    totalHealthPosts,
    revenueAgg,
    statusAgg,
    monthlyAptAgg,
    monthlyPayAgg,
    specialtyAgg,
    recentAppointments,
    recentPayments,
  ] = await Promise.all([
    usersCollection ? usersCollection.countDocuments({}) : Promise.resolve(0),
    Doctor.countDocuments({}),
    DoctorApplication.countDocuments({ status: "Pending" }),
    Appointment.countDocuments({}),
    HealthPost.countDocuments({}),
    Payment.aggregate([
      { $match: { status: "Paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    aggregateAppointmentStatuses({}),
    aggregateMonthlyAppointments({}, sixMonthsAgo),
    aggregateMonthlyPayments({}, sixMonthsAgo),
    Doctor.aggregate([
      { $group: { _id: "$specialization", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    Appointment.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select("patientName doctorName specialization appointmentDate timeSlot status fee"),
    Payment.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select("patientName doctorName amount status transactionId verifiedAt createdAt"),
  ]);

  return {
    stats: {
      totalUsers,
      totalDoctors,
      pendingApplications,
      totalAppointments,
      totalRevenue: revenueAgg[0]?.total || 0,
      totalHealthPosts,
    },
    appointmentStatusChart: buildStatusChart(statusAgg),
    monthlyTrendChart: buildMonthlySeries(
      buckets,
      monthlyAptAgg,
      monthlyPayAgg,
      "revenue"
    ),
    specialtyChart: specialtyAgg.map((item) => ({
      name: item._id || "General",
      doctors: item.count || 0,
    })),
    recentAppointments,
    recentPayments,
  };
}

// Doctor Overview: metrics and charts strictly scoped to the signed-in doctor
export async function getDoctorDashboardOverview(doctorUserId) {
  const today = getLocalTodayDateString();
  const buckets = getLastSixMonthBuckets();
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const doctorAptFilter = { doctorUserId };

  const [
    totalAppointments,
    upcomingAppointments,
    completedAppointments,
    totalHealthPosts,
    approvedPosts,
    earningsAgg,
    statusAgg,
    monthlyAptAgg,
    monthlyPayAgg,
    recentAppointments,
  ] = await Promise.all([
    Appointment.countDocuments(doctorAptFilter),
    Appointment.countDocuments({
      doctorUserId,
      appointmentDate: { $gte: today },
      status: { $in: ["Paid", "Approved"] },
    }),
    Appointment.countDocuments({ doctorUserId, status: "Completed" }),
    HealthPost.countDocuments({ doctorUserId }),
    HealthPost.countDocuments({ doctorUserId, status: "approved" }),
    Payment.aggregate([
      { $match: { doctorUserId, status: "Paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    aggregateAppointmentStatuses(doctorAptFilter),
    aggregateMonthlyAppointments(doctorAptFilter, sixMonthsAgo),
    aggregateMonthlyPayments({ doctorUserId }, sixMonthsAgo),
    Appointment.find(doctorAptFilter)
      .sort({ appointmentDate: -1, createdAt: -1 })
      .limit(5)
      .select("patientName appointmentDate timeSlot status fee symptoms"),
  ]);

  return {
    stats: {
      totalAppointments,
      upcomingAppointments,
      completedAppointments,
      totalEarnings: earningsAgg[0]?.total || 0,
      totalHealthPosts,
      approvedPosts,
    },
    appointmentStatusChart: buildStatusChart(statusAgg),
    monthlyTrendChart: buildMonthlySeries(
      buckets,
      monthlyAptAgg,
      monthlyPayAgg,
      "earnings"
    ),
    recentAppointments,
  };
}

// Patient Overview: metrics and charts strictly scoped to the signed-in patient
export async function getPatientDashboardOverview(patientId) {
  const today = getLocalTodayDateString();
  const buckets = getLastSixMonthBuckets();
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const patientAptFilter = { patientId };

  const [
    totalAppointments,
    upcomingAppointments,
    completedAppointments,
    cancelledAppointments,
    spentAgg,
    statusAgg,
    monthlyAptAgg,
    monthlyPayAgg,
    upcomingList,
    recentPayments,
  ] = await Promise.all([
    Appointment.countDocuments(patientAptFilter),
    Appointment.countDocuments({
      patientId,
      appointmentDate: { $gte: today },
      status: { $in: ["Pending", "Paid", "Approved"] },
    }),
    Appointment.countDocuments({ patientId, status: "Completed" }),
    Appointment.countDocuments({ patientId, status: "Cancelled" }),
    Payment.aggregate([
      { $match: { patientId, status: "Paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    aggregateAppointmentStatuses(patientAptFilter),
    aggregateMonthlyAppointments(patientAptFilter, sixMonthsAgo),
    aggregateMonthlyPayments({ patientId }, sixMonthsAgo),
    Appointment.find({
      patientId,
      appointmentDate: { $gte: today },
      status: { $in: ["Pending", "Paid", "Approved"] },
    })
      .sort({ appointmentDate: 1, timeSlot: 1 })
      .limit(5)
      .select("doctorName specialization chamberAddress appointmentDate timeSlot status fee"),
    Payment.find({ patientId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("doctorName amount status transactionId verifiedAt createdAt"),
  ]);

  return {
    stats: {
      totalAppointments,
      upcomingAppointments,
      completedAppointments,
      cancelledAppointments,
      totalSpent: spentAgg[0]?.total || 0,
    },
    appointmentStatusChart: buildStatusChart(statusAgg),
    monthlyTrendChart: buildMonthlySeries(
      buckets,
      monthlyAptAgg,
      monthlyPayAgg,
      "spent"
    ),
    upcomingList,
    recentPayments,
  };
}
