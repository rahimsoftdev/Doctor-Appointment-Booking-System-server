import "dotenv/config";
import app, { ensureAppInitialized } from "./app.js";

const PORT = process.env.PORT || 5000;

// Connect to MongoDB, initialize Better Auth, then start Express server
async function startServer() {
  try {
    await ensureAppInitialized();
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
