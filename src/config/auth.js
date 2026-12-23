import mongoose from "mongoose";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

let authInstance = null;

// Initialize Better Auth after MongoDB connection is established
export function initAuth() {
  if (authInstance) return authInstance;

  const client = mongoose.connection.getClient();
  const db = mongoose.connection.db;

  if (!client || !db) {
    throw new Error("MongoDB must be connected before initializing Better Auth");
  }

  const hasGoogleCreds =
    Boolean(process.env.GOOGLE_CLIENT_ID) &&
    Boolean(process.env.GOOGLE_CLIENT_SECRET);

  authInstance = betterAuth({
    database: mongodbAdapter(db, {
      client,
      transaction: false, // Works on both standalone MongoDB and Atlas replica sets
    }),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
    trustedOrigins: [process.env.CLIENT_URL || "http://localhost:3000"],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    ...(hasGoogleCreds
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "patient",
          input: false, // Prevent users from setting role during signup
        },
        isBlocked: {
          type: "boolean",
          defaultValue: false,
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        address: {
          type: "string",
          required: false,
          defaultValue: "",
        },
      },
    },
  });

  return authInstance;
}

export function getAuth() {
  return authInstance;
}
