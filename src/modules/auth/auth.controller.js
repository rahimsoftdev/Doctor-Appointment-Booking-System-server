import mongoose from "mongoose";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth } from "../../config/auth.js";
import {
  clearJwtCookie,
  setJwtCookie,
  signJwtToken,
} from "../../utils/jwt.js";

// Forward Better Auth session cookies to the Express response
function forwardBetterAuthCookies(authResponse, res) {
  const cookies = authResponse.headers.getSetCookie?.();
  if (Array.isArray(cookies)) {
    cookies.forEach((cookie) => res.append("Set-Cookie", cookie));
  }
}

// Build clean user response object without sensitive fields
function formatUserResponse(user) {
  return {
    id: user.id || user._id?.toString(),
    name: user.name,
    email: user.email,
    image: user.image || "",
    phone: user.phone || "",
    address: user.address || "",
    role: user.role || "patient",
  };
}

// POST /api/v1/auth/register — Email & password registration via Better Auth + JWT cookie
export async function registerUser(req, res) {
  try {
    const {
      name,
      email,
      password,
      phone = "",
      address = "",
      image = "",
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must be at least 2 characters long",
      });
    }

    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const normalizedImage = String(image || "").trim();
    if (normalizedImage) {
      try {
        const parsedUrl = new URL(normalizedImage);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          throw new Error("Invalid protocol");
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid profile image URL",
        });
      }
    }

    const db = mongoose.connection.db;
    const existingUser = await db
      .collection("user")
      .findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const auth = getAuth();
    const authResponse = await auth.api.signUpEmail({
      body: {
        name: String(name).trim(),
        email: normalizedEmail,
        password: String(password),
        phone: String(phone).trim(),
        address: String(address).trim(),
        ...(normalizedImage ? { image: normalizedImage } : {}),
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });

    const data = await authResponse.json();

    if (!authResponse.ok) {
      return res.status(authResponse.status || 400).json({
        success: false,
        message: data?.message || "Registration failed",
      });
    }

    forwardBetterAuthCookies(authResponse, res);

    // Fetch stored record so role and id match MongoDB document
    const createdUser =
      (await db.collection("user").findOne({ email: normalizedEmail })) ||
      data.user;

    const jwtToken = signJwtToken({
      userId: createdUser.id || createdUser._id?.toString(),
      email: createdUser.email,
      role: createdUser.role || "patient",
    });

    setJwtCookie(res, jwtToken);

    return res.status(201).json({
      success: true,
      message: "Account registered successfully",
      user: formatUserResponse(createdUser),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error during registration",
    });
  }
}

// POST /api/v1/auth/login — Email & password login via Better Auth + JWT cookie
export async function loginUser(req, res) {
  try {
    const { email, password } = req.body || {};

    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const db = mongoose.connection.db;
    const existingUser = await db
      .collection("user")
      .findOne({ email: normalizedEmail });

    if (existingUser?.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Access denied: Your account has been blocked",
      });
    }

    const auth = getAuth();
    const authResponse = await auth.api.signInEmail({
      body: {
        email: normalizedEmail,
        password: String(password),
      },
      headers: fromNodeHeaders(req.headers),
      asResponse: true,
    });

    const data = await authResponse.json();

    if (!authResponse.ok) {
      return res.status(authResponse.status || 401).json({
        success: false,
        message: data?.message || "Invalid email or password",
      });
    }

    forwardBetterAuthCookies(authResponse, res);

    const userRecord =
      (await db.collection("user").findOne({ email: normalizedEmail })) ||
      data.user;

    const jwtToken = signJwtToken({
      userId: userRecord.id || userRecord._id?.toString(),
      email: userRecord.email,
      role: userRecord.role || "patient",
    });

    setJwtCookie(res, jwtToken);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      user: formatUserResponse(userRecord),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error during login",
    });
  }
}

// POST /api/v1/auth/sync-token — Issue JWT cookie after Google OAuth via Better Auth
export async function syncJwtFromSession(req, res) {
  try {
    const auth = getAuth();
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData?.user) {
      return res.status(401).json({
        success: false,
        message: "No active authentication session found",
      });
    }

    const db = mongoose.connection.db;
    const userRecord =
      (await db
        .collection("user")
        .findOne({ email: sessionData.user.email?.toLowerCase() })) ||
      sessionData.user;

    if (userRecord.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Access denied: Your account has been blocked",
      });
    }

    const jwtToken = signJwtToken({
      userId: userRecord.id || userRecord._id?.toString(),
      email: userRecord.email,
      role: userRecord.role || "patient",
    });

    setJwtCookie(res, jwtToken);

    return res.status(200).json({
      success: true,
      user: formatUserResponse(userRecord),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to sync session token",
    });
  }
}

// GET /api/v1/auth/me — Return authenticated user from verifyToken middleware
export function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

// POST /api/v1/auth/logout — Clear JWT cookie and Better Auth session
export async function logoutUser(req, res) {
  try {
    const auth = getAuth();
    if (auth) {
      const authResponse = await auth.api.signOut({
        headers: fromNodeHeaders(req.headers),
        asResponse: true,
      });
      forwardBetterAuthCookies(authResponse, res);
    }
  } catch {
    // Proceed to clear JWT cookie even if Better Auth session already expired
  }

  clearJwtCookie(res);
  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
}
