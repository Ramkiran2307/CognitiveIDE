/*
 * ESP32 Pin Scanner Sketch
 * --------------------------
 * Upload this sketch to your ESP32 BEFORE wiring your project.
 * It continuously scans common digital pins and reports which ones
 * have a connection (pulled LOW) over Serial at 115200 baud.
 *
 * The web application reads these messages in real-time to light
 * up the correct pins on the board visualization.
 *
 * Format sent: "Sensor is connected to the device at pin X"
 *              "Nothing at pin X"
 */

// Define the pins we want to scan for ESP32.
// These are common GPIO pins exposed on most ESP32 Dev Boards.
// Avoid using pins 0, 1, 3 (TX/RX and boot) normally, but we map them as needed.
const int scannablePins[] = { 2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33 };
const int numPins = sizeof(scannablePins) / sizeof(scannablePins[0]);

// Track previous states to only send changes
bool previousStates[40]; // Enough buffer for ESP32 GPIOs

void setup() {
  Serial.begin(115200);
  
  // Configure all scannable pins as INPUT_PULLUP
  // When nothing is connected, they read HIGH
  // When connected to GND (through a component), they read LOW
  for (int i = 0; i < numPins; i++) {
    int pin = scannablePins[i];
    pinMode(pin, INPUT_PULLUP);
    previousStates[pin] = HIGH; // default: not connected
  }

  Serial.println("ESP32 Pin Scanner Ready");
  delay(1000);
}

void loop() {
  for (int i = 0; i < numPins; i++) {
    int pin = scannablePins[i];
    bool currentState = digitalRead(pin);
    
    // Only report on state CHANGE to reduce serial noise
    if (currentState != previousStates[pin]) {
      if (currentState == LOW) {
        // Something connected — pin pulled to GND
        Serial.print("Sensor is connected to the device at pin ");
        Serial.println(pin);
      } else {
        // Disconnected — pin floats back to HIGH
        Serial.print("Nothing at pin ");
        Serial.println(pin);
      }
      previousStates[pin] = currentState;
    }
  }

  delay(500); // Scan every 500ms
}
