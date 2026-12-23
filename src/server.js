import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 5000;

// Start Express HTTP server (MongoDB connection will be wired in next step)
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
