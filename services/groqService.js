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

function getProviderConfig() {
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    return {
      provider: "Groq",
      apiKey: groqKey,
      baseUrl: process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1",
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    };
  }

  const hfKey = process.env.HF_TOKEN;
  if (hfKey) {
    return {
      provider: "HF Router",
      apiKey: hfKey,
      baseUrl: process.env.HF_ROUTER_BASE_URL || "https://router.huggingface.co/v1",
      model: process.env.HF_ROUTER_MODEL || "openai/gpt-oss-120b:groq",
    };
  }

  return {
    provider: "Unknown",
    apiKey: null,
    baseUrl: null,
    model: null,
  };
}

function buildBoardContextPrompt(boardContext) {
  if (!boardContext?.name || !Array.isArray(boardContext?.pins) || boardContext.pins.length === 0) {
    return "Selected board context: not provided.";
  }

  const pins = boardContext.pins
    .map((pin) => [pin.id, pin.label].filter(Boolean).join(" "))
    .join(", ");

  const detectableHints = {
    "arduino-uno": "Scannable pins for hardware detection: D2-D13 and A0-A5.",
    "arduino-nano": "Scannable pins for hardware detection: D2-D13 and A0-A5.",
    esp32: "Scannable pins for hardware detection: D4, D5, D13, D14, D16, D17, D18, D19, D21, D22, D23, D25, D26, D27, D32, D33. Prefer these for signal/data connections.",
  };

  const detectablePrompt = detectableHints[boardContext.id] || "";

  return `Selected board: ${boardContext.name} (${boardContext.id || "unknown-id"}).\nAvailable pins: ${pins}${detectablePrompt ? `\n${detectablePrompt}` : ""}`;
}

async function generateArduinoResponse(userRequest, boardContext = null) {
  const { provider, apiKey, baseUrl, model } = getProviderConfig();

  if (!apiKey || !baseUrl || !model) {
    throw new Error("Missing API key. Add GROQ_API_KEY or HF_TOKEN to the server .env file.");
  }

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [SYSTEM_PROMPT, buildBoardContextPrompt(boardContext), `User request: ${userRequest}`].join("\n\n"),
        },
      ],
      temperature: 0.2,
      max_tokens: 4096,
      response_format: { type: "json_object" },
    }),
  });

  const rawResponse = await response.text();
  if (!response.ok) {
    throw new Error(`${provider} request failed (${response.status}): ${rawResponse || response.statusText}`);
  }

  let parsedResponse;
  try {
    parsedResponse = JSON.parse(rawResponse);
  } catch (parseErr) {
    throw new Error(`Failed to parse ${provider} response: ${parseErr.message}`);
  }

  const content = parsedResponse.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error(`No content returned from ${provider}`);
  }

  let jsonString = content.trim();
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

    if (!parsed.code || normalizedWiringMap.length === 0 || !parsed.explanation || !parsed.component) {
      throw new Error("Response JSON is missing required fields (code, wiring_map, explanation, component)");
    }

    return {
      code: String(parsed.code),
      wiring_map: normalizedWiringMap,
      explanation: String(parsed.explanation),
      component: String(parsed.component),
    };
  } catch (parseErr) {
    throw new Error(
      `Failed to parse ${provider} model response as JSON: ${parseErr.message}\nRaw response: ${content.substring(0, 200)}`
    );
  }
}

module.exports = { generateArduinoResponse };
