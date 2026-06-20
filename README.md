# ESP32 OLED Live Video Streamer

A feature-rich React web application and ESP32 micro-controller solution that streams video files from your browser and displays them in real-time as a high-frame-rate monochrome stream on an I2C-connected **SSD1306 OLED display** (128x64 pixels).

---

## 🛠️ Web App Setup & Installation

The web application handles video decoding, region cropping, spatial filtering, and binarization completely in-browser. Frames are packetized and transmitted directly to the ESP32 via WebSockets.

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (Node Package Manager)

### Quick Start
1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the local development server**:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to the address shown (usually `http://localhost:5173/`).

3. **Build the production bundle**:
   ```bash
   npm run build
   ```

---

## 🔌 Hardware Setup

To view the live stream on physical hardware, connect an SSD1306 OLED display (128x64 pixels) to your ESP32.

### Required Components
- **ESP32 DevKit** board
- **SSD1306 0.96" OLED Display** (I2C interface version, 4 pins: VCC, GND, SDA, SCL)
- Breadboard and jumper wires

### Pin Connections
Connect the OLED module to the ESP32 using the standard hardware I2C pins:

| OLED Pin | ESP32 Pin | Description |
| :--- | :--- | :--- |
| **VCC** | **3.3V** | Power (ensure 3.3V, not 5V to prevent screen damage) |
| **GND** | **GND** | Ground reference |
| **SDA** | **GPIO 21** | I2C Serial Data line |
| **SCL** | **GPIO 22** | I2C Serial Clock line |

---

## 💻 ESP32 Firmware Installation

The ESP32 runs a WebSocket server listening on port `81` that expects raw 1024-byte binary packets (representing the 128x64 display grid, packed horizontally with 8 pixels per byte).

### Required Arduino IDE Libraries
Open the **Library Manager** (`Ctrl+Shift+I` or `Cmd+Shift+I`) in the Arduino IDE and install:
1. **Adafruit SSD1306** (by Adafruit)
2. **Adafruit GFX Library** (by Adafruit)
3. **WebSockets** (by Markus Sattler)

### Flashing Instructions
1. Open the [esp.ino](file:///d:/Gits/musicplayer/esp.ino) file in the Arduino IDE.
2. Edit lines 12 & 13 with your local Wi-Fi credentials:
   ```cpp
   const char* ssid = "Your_Wi-Fi_Name";
   const char* password = "Your_Wi-Fi_Password";
   ```
3. Connect the ESP32 to your computer via USB.
4. Select your **ESP32 Dev Module** board and the corresponding Serial Port.
5. Compile and upload the sketch.
6. Open the **Serial Monitor** at `115200` baud.
7. Once connected to Wi-Fi, the OLED screen and the Serial Monitor will print the ESP32's **IP Address** (e.g., `192.168.1.100`).

---

## 🚀 How to Stream
1. Open the Web Application dashboard in your browser.
2. In the **WiFi** tab, enter the IP Address displayed on the OLED screen.
3. Click **Connect to ESP32**.
4. In the **Source** tab, click the upload box and select a video file.
5. In the **Adjust** tab, configure the rendering filters (e.g., Adaptive Thresholding, Contrast, Sharpen) and screen rotation. Hover over the **`?`** icon next to any control for details on how it alters the frame buffer.
6. Check out the **Oled Broadcast Preview** to see the binarized visual representation of what is streaming to your ESP32.
7. Click the **Generate C-Array** button on the preview casing to export any frozen frame directly into code copyable to your Arduino IDE projects.
