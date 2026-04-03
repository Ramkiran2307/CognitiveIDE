const { WebSocketServer } = require("ws");
const { SerialPort, ReadlineParser } = require("serialport");
const hardwareState = require("./state");
const { normalizePinName } = require("./pinUtils");

let wss = null;
let clients = new Set();
let serialPort = null;
let serialRetryTimer = null;

const SERIAL_RETRY_MS = 3000;

function initHardwareService(port = 8080) {
  wss = new WebSocketServer({ port });
  console.log(`🔌 WebSocket Server running on ws://localhost:${port}`);

  wss.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`[hardware] WebSocket port ${port} is already in use.`);
      return;
    }

    console.error(`[hardware] WebSocket error: ${err.message}`);
  });

  wss.on("connection", (ws) => {
    console.log("🟢 New WebSocket client connected");
    clients.add(ws);

    // Send current connection status immediately
    ws.send(
      JSON.stringify({
        arduino_connected: serialPort !== null && serialPort.isOpen,
        port: serialPort?.path || null,
      })
    );

    ws.on("close", () => {
      console.log("🔴 WebSocket client disconnected");
      clients.delete(ws);
    });
  });

  // Start scanning for Arduino
  attemptSerialConnection();
}

function broadcast(data) {
  if (!wss) return;
  const msg = JSON.stringify(data);
  clients.forEach((ws) => {
    if (ws.readyState === 1) {
      ws.send(msg);
    }
  });
}

// ── Serial Port Auto-Detection with Retry ────────────────────────────
async function attemptSerialConnection() {
  // Clear any existing retry timer
  if (serialRetryTimer) {
    clearTimeout(serialRetryTimer);
    serialRetryTimer = null;
  }

  try {
    const ports = await SerialPort.list();

    // Try to find an Arduino-like device
    const arduinoPort =
      ports.find(
        (p) =>
          p.manufacturer?.toLowerCase().includes("arduino") ||
          p.manufacturer?.toLowerCase().includes("wch") ||
          p.manufacturer?.toLowerCase().includes("ftdi") ||
          p.manufacturer?.toLowerCase().includes("silicon labs") ||
          p.vendorId
      ) || ports[0];

    if (!arduinoPort) {
      console.log(
        "⚠️  No Serial port found. Retrying in 3s..."
      );
      broadcast({ arduino_connected: false, port: null });
      scheduleRetry();
      return;
    }

    // Simple baud rate inference: ESP32s frequently use CP210x chips.
    // If not detected, default to 9600 to keep Arduino completely undisturbed.
    const mfg = (arduinoPort.manufacturer || "").toLowerCase();
    let baudRate = 9600;
    if (mfg.includes("silicon labs") || mfg.includes("cp210")) {
      baudRate = 115200;
    }

    console.log(`🔌 Opening Serial Port: ${arduinoPort.path} at ${baudRate} baud`);

    serialPort = new SerialPort({
      path: arduinoPort.path,
      baudRate: baudRate,
    });

    const parser = serialPort.pipe(
      new ReadlineParser({ delimiter: "\n" })
    );

    serialPort.on("open", () => {
      console.log(`✅ Serial connected: ${arduinoPort.path} (${baudRate} baud)`);
      broadcast({ arduino_connected: true, port: arduinoPort.path });
    });

    parser.on("data", (data) => {
      const line = data.trim();
      if (!line) return;
      console.log(`[Serial]: ${line}`);
      processArduinoOutput(line);
    });

    serialPort.on("close", () => {
      console.log("🔴 Serial port closed — will retry...");
      serialPort = null;
      broadcast({ arduino_connected: false, port: null });
      scheduleRetry();
    });

    serialPort.on("error", (err) => {
      console.error(`❌ Serial Port Error: ${err.message}`);
      serialPort = null;
      broadcast({ arduino_connected: false, port: null });
      scheduleRetry();
    });
  } catch (err) {
    console.error(`❌ Failed to connect to serial: ${err.message}`);
    broadcast({ arduino_connected: false, port: null });
    scheduleRetry();
  }
}

function scheduleRetry() {
  if (serialRetryTimer) return; // already scheduled
  serialRetryTimer = setTimeout(() => {
    serialRetryTimer = null;
    attemptSerialConnection();
  }, SERIAL_RETRY_MS);
}

// ── Process incoming serial text ─────────────────────────────────────
function processArduinoOutput(text) {
  // Pattern 1: "Sensor is connected to the device at pin X"
  const connectMatch = text.match(
    /(?:connected|attached|plugged|wired).*at pin\s+([\w\d]+)/i
  );

  // Pattern 2: "Nothing at pin X" (disconnection)
  const disconnectMatch = text.match(/nothing at pin\s+([\w\d]+)/i);

  if (connectMatch && connectMatch[1]) {
    const pinDetected = normalizePinName(connectMatch[1]);
    if (!pinDetected) {
      return;
    }

    if (hardwareState.isPinExpected(pinDetected)) {
      // ✅ Correct pin
      hardwareState.addGreenPin(pinDetected);
      broadcast({ pin: pinDetected, status: "green", expected: true });

      if (hardwareState.areAllPinsGreen()) {
        broadcast({ unlock_upload: true });
        console.log("✅ All required pins connected! Unlocking upload.");
      }
    } else {
      // ❌ Wrong pin
      const targetPin = hardwareState.getFirstUnconnectedPin();
      broadcast({ pin: pinDetected, status: "red", expected: false, expected_pin: targetPin });

      let aiMessage = `Pin ${pinDetected} is not needed for this project. Please disconnect it.`;
      if (targetPin) {
        aiMessage = `Move the wire from Pin ${pinDetected} to Pin ${targetPin}.`;
      }
      broadcast({ ai_message: aiMessage });
    }
  } else if (disconnectMatch && disconnectMatch[1]) {
    // Wire was removed — reset pin back to yellow (pending)
    const pinRemoved = normalizePinName(disconnectMatch[1]);
    if (!pinRemoved) {
      return;
    }

    if (hardwareState.isPinExpected(pinRemoved)) {
      hardwareState.removeGreenPin(pinRemoved);
      broadcast({ pin: pinRemoved, status: "yellow", expected: true });
      broadcast({ unlock_upload: false });
      return;
    }

    broadcast({ pin: pinRemoved, status: "off", expected: false });
  }
}

module.exports = { initHardwareService, broadcast };
