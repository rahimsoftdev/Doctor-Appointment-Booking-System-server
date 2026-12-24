import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { toNodeHandler } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { getAuth, initAuth } from "./config/auth.js";
import router from "./router.js";

const app = express();

let initPromise = null;

// Lazily connect MongoDB and initialize Better Auth once per runtime/cold-start
export async function ensureAppInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      try {
        await connectDB();
        initAuth();
      } catch (error) {
        initPromise = null;
        throw error;
      }
    })();
  }
  await initPromise;
}

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Strict CORS allowing credentials (httpOnly cookies) from configured client origin(s)
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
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

// Central API v1 router
app.use("/api/v1", router);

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
