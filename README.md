# AI-Powered Hardware Assistant

## Project Details

Welcome to the **AI-Powered Hardware Assistant**, built for the **JNTUH Hackathon 1**! 

This project is a full-stack, real-time intelligent hardware wiring assistant designed to support both **Arduino** and **ESP32** platforms. It helps makers, students, and engineers build hardware projects rapidly by integrating a powerful AI (via the Groq API) with real-time physical connection detection.

### Key Features
* **AI-Driven Project Generation:** Describe your hardware idea in natural language, and the Node.js backend interfaces with the Groq API (`openai/gpt-oss-120b`) to instantly generate the necessary sketch code, a comprehensive wiring map, and explanations.
* **Real-Time Wiring Detection:** A specialized hardware-scanning sketch runs on your Arduino or ESP32, continually reading physical connections (via serial port at baud rates like 9600 or 115200) and broadcasting updates over WebSockets to the frontend.
* **Interactive Visual Interface:** A React-based UI (powered by Vite and React-Konva) provides a dynamic, visual canvas that mirrors your physical breadboard and microcontroller. It provides immediate visual feedback (e.g., green/red status indicators) on the pins you wire up in real life.
* **Live Problem Correction:** As you wire the components, the system tracks any deviations from the AI's intended wiring map and provides real-time correction messages in a chat panel to help debug your circuit.

---

## Setup Instructions

### Prerequisites
* **Node.js**: v18.0.0 or higher.
* **Hardware**: An Arduino or ESP32 board, along with basic components (sensors, wires).
* **Arduino IDE**: To flash the physical pin-scanning sketches to your microcontroller.
* **Groq API Key**: Needed for the AI generative features.

### 1. Backend Setup (Node.js/Express)
1. Navigate to the root directory of the project.
2. Install the backend dependencies:
   ```bash
   npm install
   ```
3. Set your Groq API key by creating a `.env` file in the root folder with the following configuration:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   GROQ_MODEL=openai/gpt-oss-120b
   PORT=3000
   ```
4. Start the backend development server:
   ```bash
   npm run dev
   ```

### 2. Frontend Setup (React/Vite)
1. Open a new terminal and navigate to the `client` directory:
   ```bash
   cd client
   ```
2. Install the frontend dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

### 3. Hardware Setup (Arduino/ESP32)
1. Depending on your connected microcontroller, navigate to either the `arduino/` or `esp32/` directories present in the project root.
2. Open the respective sketch (e.g., `esp32_pin_scanner.ino`) using the Arduino IDE.
3. Configure the Arduino IDE to target your specific board model and COM port.
4. Flash the sketch to the board. Keep the device plugged in via USB so the local backend can monitor its Serial telemetry.

---

## Technical Stack
* **Frontend**: React 19, Vite, React-Konva (for canvas manipulation), Tailwind CSS/Custom styles.
* **Backend**: Node.js, Express, `serialport` for hardware communication, `ws` for live WebSockets.
* **Hardware Interfacing**: C++ (Arduino Core) scanning dynamic pin states.
* **AI Provider**: Groq SDK (`openai/gpt-oss-120b`).

---

## Project Structure
```text
├── client/                 # React Vite frontend application
├── arduino/                # Pin-scanning Arduino sketches
├── esp32/                  # Pin-scanning ESP32 sketches
├── routes/                 # Express API routes (e.g., generate.js)
├── services/               # Services for LLM/Groq and Serial hardware tasks
├── server.js               # Node.js backend entry point & WebSocket server
├── package.json            # Backend dependencies
└── README.md               # Project documentation
```

---

## Point of Contact

For questions, collaborations, or hackathon judging support:

* **Name**: Ramki (Update with full name and team details if needed)
* **Hackathon**: JNTUH Hackathon 1
* **Email / Phone**: [Enter Email Here] / [Enter Contact Info Here]
* **GitHub**: [Link to Repository]

*We hope this tool empowers the next generation of hardware innovators! Happy building!*
