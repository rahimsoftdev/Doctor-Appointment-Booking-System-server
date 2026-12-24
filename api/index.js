import "dotenv/config";
import app, { ensureAppInitialized } from "../src/app.js";

// Vercel serverless entrypoint: ensure DB & Better Auth initialize before handling request
export default async function handler(req, res) {
  await ensureAppInitialized();
  return app(req, res);
}
