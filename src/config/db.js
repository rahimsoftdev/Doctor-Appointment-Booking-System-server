import mongoose from "mongoose";

// Connect to MongoDB via Mongoose using URI from environment variables
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing in environment variables (.env)");
  }

  // Reuse existing connection if already established
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn.connection;
}
