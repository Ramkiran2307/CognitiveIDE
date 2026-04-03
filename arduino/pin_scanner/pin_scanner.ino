/*
 * Arduino Pin Scanner Sketch
 * --------------------------
 * Upload this sketch to your Arduino BEFORE wiring your project.
 * It continuously scans digital pins 2–13 and reports which ones
 * have a connection (pulled LOW) over Serial at 9600 baud.
 *
 * The web application reads these messages in real-time to light
 * up the correct pins on the board visualization.
 *
 * Format sent: "Sensor is connected to the device at pin X"
 *              "Nothing at pin X"
 */

// Define the range of pins to scan
const int START_PIN = 2;
const int END_PIN = 13;

// Track previous states to only send changes
bool previousStates[14]; // index 0-13, only 2-13 used

void setup() {
  Serial.begin(9600);
  
  // Configure all scannable pins as INPUT_PULLUP
  // When nothing is connected, they read HIGH
  // When connected to GND (through a component), they read LOW
  for (int pin = START_PIN; pin <= END_PIN; pin++) {
    pinMode(pin, INPUT_PULLUP);
    previousStates[pin] = HIGH; // default: not connected
  }

  Serial.println("Pin Scanner Ready");
  delay(1000);
}

void loop() {
  for (int pin = START_PIN; pin <= END_PIN; pin++) {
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

  // Also check analog pins A0-A5 (digital pins 14-19 on Uno)
  for (int aPin = A0; aPin <= A5; aPin++) {
    pinMode(aPin, INPUT_PULLUP);
    bool currentState = digitalRead(aPin);
    int pinIndex = aPin; // A0=14, A1=15, etc. on Uno
    
    // We reuse a simple approach: just report changes
    // Note: analog pins share indices above 13
    static bool analogPrevious[6] = {HIGH, HIGH, HIGH, HIGH, HIGH, HIGH};
    int idx = aPin - A0;
    
    if (currentState != analogPrevious[idx]) {
      if (currentState == LOW) {
        Serial.print("Sensor is connected to the device at pin A");
        Serial.println(idx);
      } else {
        Serial.print("Nothing at pin A");
        Serial.println(idx);
      }
      analogPrevious[idx] = currentState;
    }
  }

  delay(500); // Scan every 500ms
}
