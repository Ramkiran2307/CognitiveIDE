export function normalizePinValue(pinValue) {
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

function buildAliases(pin) {
  const aliases = new Set();
  const normalizedId = normalizePinValue(pin.id);
  const normalizedLabel = normalizePinValue(pin.label);

  if (normalizedId) {
    aliases.add(normalizedId);
  }

  if (normalizedLabel) {
    aliases.add(normalizedLabel);
  }

  if (/^D\d+$/.test(pin.id)) {
    aliases.add(pin.id);
    aliases.add(pin.id.slice(1));
  }

  const labelDigits = String(pin.label || "").match(/\((\d+)\)/);
  if (labelDigits) {
    aliases.add(`D${labelDigits[1]}`);
    aliases.add(labelDigits[1]);
  }

  return [...aliases];
}

export function resolvePinId(pinValue, boardConfig, usageTracker = null) {
  if (!boardConfig?.pins?.length) {
    return null;
  }

  const normalizedTarget = normalizePinValue(pinValue);
  if (!normalizedTarget) {
    return null;
  }

  const matches = boardConfig.pins.filter((pin) => buildAliases(pin).includes(normalizedTarget));
  if (matches.length === 0) {
    return null;
  }

  if (!usageTracker) {
    return matches[0].id;
  }

  const currentIndex = usageTracker[normalizedTarget] || 0;
  const resolved = matches[currentIndex] || matches[0];
  usageTracker[normalizedTarget] = currentIndex + 1;
  return resolved.id;
}

/**
 * Matches pins returned from the backend to the specific board's pin schema.
 * @param {Array} wiringMap - From API e.g. [{pin: "D4", label: "Data"}, {pin: "GND", label: "Ground"}]
 * @param {Object} boardConfig - Current selected board from boardConfigs
 * @returns {Array} List of matched pin string IDs to light up on the canvas
 */
export function matchPinsToConfig(wiringMap, boardConfig) {
  if (!Array.isArray(wiringMap) || !boardConfig?.pins) {
    return [];
  }

  const usageTracker = {};

  return wiringMap
    .map((target) => {
      const matchedId = resolvePinId(target?.pin, boardConfig, usageTracker);
      if (!matchedId) {
        console.warn(`Could not map requested pin "${target?.pin}" to board ${boardConfig.name}`);
      }
      return matchedId;
    })
    .filter(Boolean);
}
