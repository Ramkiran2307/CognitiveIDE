require("dotenv").config();
const express = require("express");
const cors = require("cors");
const generateRoute = require("./routes/generate");
const { initHardwareService } = require("./services/hardwareService");

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Routes ─────────────────────────────────────────────
app.use("/api", generateRoute);

// ── Health check ───────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    message: "Arduino Assistant API is running",
    endpoint: "POST /api/generate",
  });
});

// ── Global error handler ───────────────────────────────
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// ── Start server ───────────────────────────────────────
const server = app.listen(PORT, () => {
  console.log(`✅ Express Server running on http://localhost:${PORT}`);
  console.log(`📡 POST http://localhost:${PORT}/api/generate`);
  
  // Start WebSocket & Serial port integration
  initHardwareService(8080);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`[server] Port ${PORT} is already in use. Another backend instance may already be running.`);
    return;
  }

  console.error("[server] Failed to start:", err.message);
});
