import "dotenv/config";
import cors from "cors";
import express from "express";
import { getJwtSecret } from "./config/auth.js";
import { pool } from "./config/database.js";
import applicationRoutes from "./routes/applications.routes.js";
import authRoutes from "./routes/auth.routes.js";

const app = express();
const port = process.env.PORT || 5000;

getJwtSecret();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  }),
);
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRoutes);
app.use("/api/applications", applicationRoutes);

app.get("/api/health", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    response.json({
      status: "ok",
      service: "careertrack-api",
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error.message);
    response.status(503).json({
      status: "error",
      service: "careertrack-api",
      database: "unavailable",
    });
  }
});

app.use((_request, response) => {
  response.status(404).json({ error: "Route not found." });
});

app.use((error, _request, response, _next) => {
  const statusCode = error.status || 500;
  if (statusCode >= 500) {
    console.error("API request failed:", error.message);
  }
  response.status(statusCode).json({
    error: statusCode >= 500 ? "Internal server error." : error.message,
  });
});

app.listen(port, () => {
  console.log(`CareerTrack API listening on http://localhost:${port}`);
});
