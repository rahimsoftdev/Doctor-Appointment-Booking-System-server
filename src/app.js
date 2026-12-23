import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { toNodeHandler } from "better-auth/node";
import { getAuth } from "./config/auth.js";
import authRoutes from "./modules/auth/auth.routes.js";

const app = express();

// Strict CORS allowing credentials (httpOnly cookies) from client origin
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Mount Better Auth handler BEFORE express.json() (Express 5 wildcard syntax)
app.all("/api/auth/{*any}", (req, res, next) => {
  const auth = getAuth();
  if (!auth) {
    return res.status(503).json({
      success: false,
      message: "Authentication service is not initialized",
    });
  }
  return toNodeHandler(auth)(req, res, next);
});

// Body parser & cookie middleware for modular Express routes
app.use(express.json());
app.use(cookieParser());

// Modular Auth API routes (Register, Login, Google JWT Sync, Me, Logout)
app.use("/api/v1/auth", authRoutes);

// Health check routes
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Doctor Appointment Booking API is running",
  });
});

app.get("/api/health", (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    success: true,
    status: "OK",
    database: isDbConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Fallback 404 handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
});

export default app;
