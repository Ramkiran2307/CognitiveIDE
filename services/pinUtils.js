const NON_DETECTABLE_PINS = new Set([
  "GND",
  "5V",
  "3V3",
  "VIN",
  "VCC",
  "AREF",
  "IOREF",
  "RESET",
  "RST",
  "EN",
]);

const BOARD_SCANNABLE_PINS = {
  "arduino-uno": new Set([
    "D2",
    "D3",
    "D4",
    "D5",
    "D6",
    "D7",
    "D8",
    "D9",
    "D10",
    "D11",
    "D12",
    "D13",
    "A0",
    "A1",
    "A2",
    "A3",
    "A4",
    "A5",
  ]),
  "arduino-nano": new Set([
    "D2",
    "D3",
    "D4",
    "D5",
    "D6",
    "D7",
    "D8",
    "D9",
    "D10",
    "D11",
    "D12",
    "D13",
    "A0",
    "A1",
    "A2",
    "A3",
    "A4",
    "A5",
  ]),
  esp32: new Set([
    "D4",
    "D5",
    "D13",
    "D14",
    "D16",
    "D17",
    "D18",
    "D19",
    "D21",
    "D22",
    "D23",
    "D25",
    "D26",
    "D27",
    "D32",
    "D33",
  ]),
};

function normalizePinName(pinValue) {
  if (pinValue === undefined || pinValue === null) {
    return null;
  }

  let value = String(pinValue).trim().toUpperCase();
  if (!value) {
    return null;
  }

  value = value
    .replace(/[()]/g, " ")
    .replace(/[~]/g, "")
    .replace(/\bPIN\b/g, "")
    .replace(/\bDIGITAL\b/g, "D")
    .replace(/\bANALOG\b/g, "A")
    .replace(/\bGPIO\b/g, "D")
    .replace(/[_\s-]+/g, "")
    .replace(/\.+/g, "");

  if (value === "GROUND" || value.startsWith("GND")) {
    return "GND";
  }

  if (value === "VCC" || value === "VDD") {
    return "VCC";
  }

  if (value === "5VOLTS" || value === "5VOLT") {
    return "5V";
  }

  if (value === "33V" || value === "3V3" || value === "33VOLTS") {
    return "3V3";
  }

  const analogMatch = value.match(/^A(\d+)$/);
  if (analogMatch) {
    return `A${analogMatch[1]}`;
  }

  const digitalMatch = value.match(/^D?(\d+)$/);
  if (digitalMatch) {
    return `D${digitalMatch[1]}`;
  }

  const rxTxMatch = value.match(/^(RX|TX)(\d*)$/);
  if (rxTxMatch) {
    return `${rxTxMatch[1]}${rxTxMatch[2] || ""}`;
  }

  return value;
}

function inferDetectablePin(pinValue, boardContext = null) {
  const normalized = normalizePinName(pinValue);

  if (!normalized || NON_DETECTABLE_PINS.has(normalized)) {
    return false;
  }

  const boardId = boardContext?.id;
  const scannablePins = boardId ? BOARD_SCANNABLE_PINS[boardId] : null;

  if (scannablePins) {
    return scannablePins.has(normalized);
  }

  if (/^A\d+$/.test(normalized)) {
    return true;
  }

  if (/^D\d+$/.test(normalized)) {
    return true;
  }

  return false;
}

function normalizeWiringMapEntry(entry, boardContext = null) {
  const normalizedPin = normalizePinName(entry?.pin);
  if (!normalizedPin) {
    return null;
  }

  const detectable =
    typeof entry?.detectable === "boolean"
      ? entry.detectable
      : inferDetectablePin(normalizedPin, boardContext);

  return {
    pin: normalizedPin,
    label: typeof entry?.label === "string" && entry.label.trim() ? entry.label.trim() : normalizedPin,
    expected_state:
      typeof entry?.expected_state === "string" && entry.expected_state.trim()
        ? entry.expected_state.trim().toUpperCase()
        : detectable
          ? "LOW"
          : "REFERENCE",
    detectable,
  };
}

module.exports = {
  inferDetectablePin,
  normalizePinName,
  normalizeWiringMapEntry,
};
