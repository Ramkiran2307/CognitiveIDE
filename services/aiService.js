const { GoogleGenerativeAI } = require("@google/generative-ai");
const { normalizeWiringMapEntry } = require("./pinUtils");

const SYSTEM_PROMPT = `You are an expert embedded-systems assistant for beginners.
Respond ONLY with a valid JSON object. Do not use markdown, code fences, or extra commentary.

Return exactly this structure:
{
  "code": "<complete Arduino sketch as escaped string>",
  "wiring_map": [
    {
      "pin": "D4",
      "label": "Sensor data",
      "expected_state": "LOW",
      "detectable": true
    },
    {
      "pin": "5V",
      "label": "Sensor power",
      "expected_state": "REFERENCE",
      "detectable": false
    }
  ],
  "explanation": "<one sentence describing what the project does>",
  "component": "<main component or project name>"
}

Rules:
- Use the selected board context when it is provided.
- Only choose pins that exist on the selected board.
- Do not default to DHT11 or any specific sensor unless the user asked for it.
- Use exact board pin names such as D4, A0, 5V, GND, 3V3, VIN, RX0, TX1.
- Mark only signal or data pins as "detectable": true.
- Mark power, ground, reset, enable, AREF, IOREF, and VIN pins as "detectable": false with expected_state "REFERENCE".
- Keep the explanation concise and practical.
- Generate a complete sketch that matches the wiring map.`;

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add it to the server .env file.");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
}

function buildBoardContextPrompt(boardContext) {
  if (!boardContext?.name || !Array.isArray(boardContext?.pins) || boardContext.pins.length === 0) {
    return "Selected board context: not provided.";
  }

  const pins = boardContext.pins
    .map((pin) => [pin.id, pin.label].filter(Boolean).join(" "))
    .join(", ");

  return `Selected board: ${boardContext.name} (${boardContext.id || "unknown-id"}).\nAvailable pins: ${pins}`;
}

/**
 * Sends the user's hardware request to Google Gemini API and returns
 * the parsed JSON response with code, wiring_map, and explanation.
 *
 * @param {string} userRequest - The user's hardware project description
 * @param {{id?: string, name?: string, pins?: Array<{id: string, label?: string}>}|null} boardContext
 * @returns {Promise<{code: string, wiring_map: Array, explanation: string, component: string}>}
 */
async function generateArduinoResponse(userRequest, boardContext = null) {
  const model = getModel();
  const prompt = [
    SYSTEM_PROMPT,
    buildBoardContextPrompt(boardContext),
    `User request: ${userRequest}`,
  ].join("\n\n");

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 4096,
    },
  });

  const response = result.response;
  const content = response.text();

  if (!content) {
    throw new Error("No content returned from Gemini API");
  }

  // ── Parse JSON from response ───────────────────────
  let jsonString = content.trim();

  // Strip markdown code fences if present
  if (jsonString.startsWith("```")) {
    jsonString = jsonString.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }

  try {
    const parsed = JSON.parse(jsonString);
    const normalizedWiringMap = Array.isArray(parsed.wiring_map)
      ? parsed.wiring_map
          .map((entry) => normalizeWiringMapEntry(entry, boardContext))
          .filter(Boolean)
      : [];

    // Validate expected fields exist
    if (!parsed.code || normalizedWiringMap.length === 0 || !parsed.explanation || !parsed.component) {
      throw new Error(
        "Response JSON is missing required fields (code, wiring_map, explanation, component)"
      );
    }

    return {
      code: String(parsed.code),
      wiring_map: normalizedWiringMap,
      explanation: String(parsed.explanation),
      component: String(parsed.component),
    };
  } catch (parseErr) {
    throw new Error(
      `Failed to parse Gemini response as JSON: ${parseErr.message}\nRaw response: ${content.substring(0, 200)}`
    );
  }
}

module.exports = { generateArduinoResponse };
