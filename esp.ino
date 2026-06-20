#include <WiFi.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <WebSocketsServer.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define SCREEN_ADDRESS 0x3C

// Your hardcoded network credentials
const char* ssid = "Adhil's Galaxy";
const char* password = "bravosix";

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
WebSocketsServer webSocket = WebSocketsServer(81);  // WebSocket server on port 81

unsigned long lastFrameTime = 0;
int frameCount = 0;

// Triggers whenever a video frame packet lands over Wi-Fi
void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t *payload, size_t length) {
  if (type == WStype_BIN) {
    if (length == 1024) { // 128x64 1-bit buffer chunk
      display.clearDisplay();
      display.drawBitmap(0, 0, payload, 128, 64, WHITE);
      display.display();

      // FPS tracking counter
      frameCount++;
      if (millis() - lastFrameTime >= 1000) {
        Serial.printf("Streaming Performance: %d FPS\n", frameCount);
        frameCount = 0;
        lastFrameTime = millis();
      }
    }
  } else if (type == WStype_CONNECTED) {
    Serial.printf("Laptop connected on client ID: %u\n", num);
  } else if (type == WStype_DISCONNECTED) {
    Serial.printf("Laptop disconnected on client ID: %u\n", num);
  }
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);

  if (!display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
    Serial.println(F("OLED allocation failed"));
    for (;;);
  }

  // Set up baseline display parameters
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(WHITE);
  
  // Connect to the specific Wi-Fi Network
  Serial.print("Connecting to ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);

  // Animate a loading status on the OLED while waiting
  int dotCount = 0;
  while (WiFi.status() != WL_CONNECTED) {
    display.clearDisplay();
    display.setCursor(0, 20);
    display.print("Connecting to Wi-Fi");
    for(int i = 0; i < dotCount; i++) display.print(".");
    display.display();
    
    dotCount = (dotCount + 1) % 4;
    delay(500);
    Serial.print(".");
  }

  // Successfully Connected
  Serial.print("\n>>> Wi-Fi Connected! IP Address: ");
  Serial.println(WiFi.localIP());

  // Show the IP on the OLED screen so you know what address to enter on your laptop
  display.clearDisplay();
  display.setCursor(0, 10);
  display.println("Connected!");
  display.println("");
  display.println("Target IP Address:");
  display.setTextSize(2);
  display.println(WiFi.localIP());
  display.display();

  // Reset text size for incoming video layers and start WebSockets
  display.setTextSize(1);
  webSocket.begin();
  webSocket.onEvent(onWebSocketEvent);
}

void loop() {
  // Directly process network frames if connected
  if (WiFi.status() == WL_CONNECTED) {
    webSocket.loop();
  }
}