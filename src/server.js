import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { initAuth } from "./config/auth.js";

const PORT = process.env.PORT || 5000;

// Connect to MongoDB, initialize Better Auth, then start Express server
async function startServer() {
  try {
    await connectDB();
    initAuth();
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
