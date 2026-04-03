/*
 * ESP32 Pin Scanner Sketch
 * --------------------------
 * Upload this sketch to your ESP32 BEFORE wiring your project.
 * It scans the common GPIO pins that are safe for pull-up based
 * detection and reports which ones are pulled LOW over Serial.
 *
 * The web application reads these messages in real-time to light
 * up the correct pins on the ESP32 board visualization.
 *
 * Format sent: "Sensor is connected to the device at pin X"
 *              "Nothing at pin X"
 *
 * Note: ESP32 uses 3.3V logic.
 */

// Common safe GPIOs used by the ESP32 workflow in this app
const int scanPins[] = {4, 5, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33};
const int NUM_PINS = sizeof(scanPins) / sizeof(scanPins[0]);

// Track states since ESP32 GPIO numbers are not sequential.
bool previousStates[40];

void setup() {
  Serial.begin(115200);
  
  for (int i = 0; i < NUM_PINS; i++) {
    int pin = scanPins[i];
    
    if (pin < 34) {
      pinMode(pin, INPUT_PULLUP);
    } else {
      pinMode(pin, INPUT);
    }
    
    previousStates[pin] = HIGH;
  }

  Serial.println("ESP32 Pin Scanner Ready");
  delay(1000);
}

void loop() {
  for (int i = 0; i < NUM_PINS; i++) {
    int pin = scanPins[i];
    bool currentState = digitalRead(pin);
    
    if (currentState != previousStates[pin]) {
      if (currentState == LOW) {
        Serial.print("Sensor is connected to the device at pin ");
        Serial.println(pin);
      } else {
        Serial.print("Nothing at pin ");
        Serial.println(pin);
      }
      previousStates[pin] = currentState;
    }
  }

  delay(200);
}
