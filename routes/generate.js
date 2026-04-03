const express = require("express");
const router = express.Router();
const { generateArduinoResponse } = require("../services/groqService");
const hardwareState = require("../services/state");

function sanitizeBoardContext(board) {
  if (!board || typeof board !== "object") {
    return null;
  }

  const pins = Array.isArray(board.pins)
    ? board.pins
        .filter((pin) => pin && typeof pin.id === "string" && pin.id.trim())
        .map((pin) => ({
          id: pin.id.trim(),
          label: typeof pin.label === "string" ? pin.label.trim() : "",
        }))
    : [];

  return {
    id: typeof board.id === "string" ? board.id.trim() : "",
    name: typeof board.name === "string" ? board.name.trim() : "",
    pins,
  };
}

router.post("/generate", async (req, res) => {
  try {
    const { user_request, board } = req.body;

    if (!user_request || typeof user_request !== "string" || !user_request.trim()) {
      return res.status(400).json({
        error: "Missing or invalid 'user_request' field. It must be a non-empty string.",
      });
    }

    console.log(`[api] Received request: "${user_request.substring(0, 80)}..."`);

    const boardContext = sanitizeBoardContext(board);
    const result = await generateArduinoResponse(user_request.trim(), boardContext);

    if (result && result.wiring_map) {
      hardwareState.setWiringMap(result.wiring_map);
      console.log(`[api] Updated wiring map with ${result.wiring_map.length} expected pins.`);
    }

    console.log("[api] Successfully generated response");
    return res.json(result);
  } catch (err) {
    console.error("[api] Error in /generate:", err.message);

    if (err.message.includes("(402)")) {
      return res.status(402).json({
        error: "Model provider billing issue",
        details: err.message,
      });
    }

    if (err.message.includes("429") || err.message.toLowerCase().includes("quota")) {
      return res.status(429).json({
        error: "Model provider quota exceeded or unavailable for this key",
        details: err.message,
      });
    }

    if (err.message.includes("JSON")) {
      return res.status(502).json({
        error: "Failed to parse response from model provider",
        details: err.message,
      });
    }

    return res.status(502).json({
      error: "Failed to get response from model provider",
      details: err.message,
    });
  }
});

module.exports = router;
