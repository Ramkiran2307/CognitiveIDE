const { normalizePinName, normalizeWiringMapEntry } = require("./pinUtils");

class HardwareState {
  constructor() {
    this.currentWiringMap = [];
    this.greenPins = new Set();
  }

  setWiringMap(map) {
    this.currentWiringMap = Array.isArray(map)
      ? map.map((entry) => normalizeWiringMapEntry(entry)).filter(Boolean)
      : [];
    this.greenPins.clear();
  }

  getWiringMap() {
    return this.currentWiringMap;
  }

  getDetectablePins() {
    return this.currentWiringMap.filter((pin) => pin.detectable);
  }

  isPinExpected(pinName) {
    const targetPin = normalizePinName(pinName);
    if (!targetPin) {
      return false;
    }

    return this.getDetectablePins().some((pin) => pin.pin === targetPin);
  }

  addGreenPin(pinName) {
    const targetPin = normalizePinName(pinName);
    if (this.isPinExpected(targetPin)) {
      this.greenPins.add(targetPin);
    }
  }

  isPinGreen(pinName) {
    const targetPin = normalizePinName(pinName);
    return targetPin ? this.greenPins.has(targetPin) : false;
  }

  removeGreenPin(pinName) {
    const targetPin = normalizePinName(pinName);
    if (targetPin) {
      this.greenPins.delete(targetPin);
    }
  }

  getFirstUnconnectedPin() {
    for (const p of this.getDetectablePins()) {
      if (!this.isPinGreen(p.pin)) {
        return p.pin;
      }
    }
    return null;
  }

  areAllPinsGreen() {
    const detectablePins = this.getDetectablePins();
    if (detectablePins.length === 0) {
      return false;
    }

    return detectablePins.every((pin) => this.greenPins.has(pin.pin));
  }
}

// Export a singleton instance
const hardwareState = new HardwareState();
module.exports = hardwareState;
