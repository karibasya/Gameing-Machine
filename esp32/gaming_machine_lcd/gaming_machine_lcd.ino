#include <WiFi.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h>
#include <LiquidCrystal_I2C.h>

// WiFi credentials
const char* WIFI_SSID = "Niru";
const char* WIFI_PASS = "niru@1234";

// Gaming machine API - UPDATE with your computer's IP address
const char* API_BASE = "http://10.95.158.49:5000"; // Gaming machine runs on port 5000
const char* DEVICE_ID = "esp32-gaming-1";

// RC522 Pins (SDA, SCK, MOSI, MISO, RST)
#define SS_PIN 5
#define RST_PIN 27
MFRC522 rfid(SS_PIN, RST_PIN);

// LCD Display (16x2) - I2C connection
// VCC -> 5V, GND -> GND, SDA -> GPIO 21, SCL -> GPIO 22
LiquidCrystal_I2C lcd(0x27, 16, 2); // I2C address 0x27, 16 columns, 2 rows

// No button needed - card scan controls everything

// Game state variables
String currentCardId = "";
String currentPlayerName = "";
int currentBalance = 0;
bool canPlay = false;
String currentSessionId = "";
bool gameActive = false;
unsigned long lastCardScan = 0;
unsigned long gameStartTime = 0;
// No button press tracking needed
const int DEBOUNCE_DELAY = 500;
const unsigned long GAME_DURATION = 60000; // 1 minute in milliseconds

// Custom LCD characters
byte happyFace[8] = {
  0b00000,
  0b01010,
  0b00000,
  0b00000,
  0b10001,
  0b01110,
  0b00000,
  0b00000
};

byte sadFace[8] = {
  0b00000,
  0b01010,
  0b00000,
  0b00000,
  0b01110,
  0b10001,
  0b00000,
  0b00000
};

String uidToHex(MFRC522::Uid *uid) {
  String hex = "";
  for (byte i = 0; i < uid->size; i++) {
    if (uid->uidByte[i] < 0x10) hex += "0";
    hex += String(uid->uidByte[i], HEX);
  }
  hex.toLowerCase();
  return hex;
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  
  Serial.println("=== ESP32 Gaming Machine ===");
  
  // Initialize LCD
  lcd.init();
  lcd.backlight();
  lcd.createChar(0, happyFace);
  lcd.createChar(1, sadFace);
  
  // Show startup message
  lcd.setCursor(0, 0);
  lcd.print("Gaming Machine");
  lcd.setCursor(0, 1);
  lcd.print("Starting...");
  
  // No pins to initialize - using only I2C and SPI
  
  // Initialize WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  
  lcd.setCursor(0, 1);
  lcd.print("Connecting WiFi.");
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
    if (attempts % 3 == 0) {
      lcd.print(".");
    }
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(" WiFi connected!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
    
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi Connected");
    lcd.setCursor(0, 1);
    lcd.print(WiFi.localIP());
    delay(2000);
  } else {
    Serial.println("WiFi connection failed!");
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("WiFi Failed!");
    lcd.setCursor(0, 1);
    lcd.print("Check Settings");
    delay(3000);
  }
  
  // Initialize RFID
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("RFID initialized");
  
  // Show ready message
  showReadyScreen();
}

void showReadyScreen() {
  static int screenCycle = 0;
  static unsigned long lastCycle = 0;

  // Cycle through different welcome messages every 3 seconds
  if (millis() - lastCycle > 3000) {
    lastCycle = millis();
    screenCycle = (screenCycle + 1) % 3;
  }

  lcd.clear();
  lcd.setCursor(0, 0);

  switch (screenCycle) {
    case 0:
      lcd.print("Scan Your Card");
      lcd.setCursor(0, 1);
      lcd.print("To Start Gaming");
      break;
    case 1:
      lcd.print("Welcome to Arcade!");
      lcd.setCursor(0, 1);
      lcd.print("Game: Rs.10/min");
      break;
    case 2:
      lcd.print("Gaming Machine");
      lcd.setCursor(0, 1);
      lcd.print("Ready for Play!");
      break;
  }
}

void showCardInfo(String cardId, String playerName, int balance, bool eligible) {
  // First line: Player name (truncated if needed)
  lcd.clear();
  lcd.setCursor(0, 0);
  if (playerName.length() > 0 && playerName != "Unknown") {
    if (playerName.length() > 16) {
      lcd.print(playerName.substring(0, 13) + "...");
    } else {
      lcd.print(playerName);
    }
  } else {
    lcd.print("Card: " + cardId.substring(0, 11));
  }

  // Second line: Balance and status with game cost
  lcd.setCursor(0, 1);
  lcd.print("Rs." + String(balance));

  if (eligible) {
    lcd.setCursor(8, 1);
    lcd.print("Cost:10");
    lcd.setCursor(15, 1);
    lcd.write(0); // Happy face
  } else {
    lcd.setCursor(10, 1);
    lcd.write(1); // Sad face
    lcd.print("LOW");
  }
}

void showGameStarted(String sessionId, int newBalance) {
  gameStartTime = millis(); // Record game start time

  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("GAME STARTED!");
  lcd.setCursor(0, 1);
  lcd.print("New Bal: Rs." + String(newBalance));
  delay(2000);

  // Show game active screen with player name
  showGameActive();
}

void showGameActive() {
  if (!gameActive) return;

  unsigned long elapsed = millis() - gameStartTime;
  unsigned long remaining = GAME_DURATION - elapsed;

  if (remaining > 0) {
    int secondsLeft = remaining / 1000;

    lcd.clear();
    lcd.setCursor(0, 0);
    // Show player name or session ID
    if (currentPlayerName.length() > 0 && currentPlayerName != "Unknown") {
      String displayName = currentPlayerName.length() > 10 ?
        currentPlayerName.substring(0, 7) + "..." : currentPlayerName;
      lcd.print(displayName + " - Game");
    } else {
      lcd.print("Card " + currentCardId.substring(0, 6));
    }

    lcd.setCursor(0, 1);
    lcd.print("Time: ");
    if (secondsLeft < 10) lcd.print("0");
    lcd.print(secondsLeft);
    lcd.print("s left");
  }
}

void showGameEnded() {
  gameActive = false;
  gameStartTime = 0;

  // Show session summary
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("TIME UP!");
  lcd.setCursor(0, 1);
  lcd.print("Session Complete");
  delay(2000);

  // Show final balance if we have it
  if (currentCardId.length() > 0) {
    // We don't have the final balance from the API response, but we can show the player name
    lcd.clear();
    lcd.setCursor(0, 0);
    if (currentPlayerName.length() > 0 && currentPlayerName != "Unknown") {
      String displayName = currentPlayerName.length() > 12 ?
        currentPlayerName.substring(0, 9) + "..." : currentPlayerName;
      lcd.print(displayName + " Done!");
    } else {
      lcd.print("Game Complete!");
    }
    lcd.setCursor(0, 1);
    lcd.print("Thank You!");
    delay(3000);
  }

  currentSessionId = "";
  showReadyScreen();
}

void showError(String message) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("ERROR!");
  lcd.setCursor(0, 1);
  if (message.length() > 16) {
    lcd.print(message.substring(0, 16));
  } else {
    lcd.print(message);
  }
  delay(3000);
}

bool checkCardBalance(String cardId) {
  if (WiFi.status() != WL_CONNECTED) {
    showError("No WiFi!");
    return false;
  }
  
  HTTPClient http;
  String checkUrl = String(API_BASE) + "/cards/" + cardId + "/check";
  http.begin(checkUrl);
  int code = http.GET();
  
  Serial.printf("GET %s -> %d\n", checkUrl.c_str(), code);
  
  if (code == 200) {
    String response = http.getString();
    Serial.println("Card check response: " + response);
    
    StaticJsonDocument<1024> doc;
    DeserializationError error = deserializeJson(doc, response);
    
    if (!error) {
      currentCardId = doc["cardId"] | cardId;
      currentPlayerName = doc["player"]["name"] | "Unknown";
      currentBalance = doc["balance"] | 0;
      canPlay = doc["canPlay"] | false;
      
      showCardInfo(currentCardId, currentPlayerName, currentBalance, canPlay);
      http.end();
      return true;
    } else {
      showError("Parse Error");
    }
  } else if (code == 404) {
    showError("Card Not Found");
  } else {
    showError("Server Error");
  }
  
  http.end();
  return false;
}

bool startGame(String cardId) {
  if (WiFi.status() != WL_CONNECTED) {
    showError("No WiFi!");
    return false;
  }
  
  HTTPClient http;
  String playUrl = String(API_BASE) + "/cards/" + cardId + "/play";
  http.begin(playUrl);
  http.addHeader("Content-Type", "application/json");
  
  int code = http.POST("{}");
  Serial.printf("POST %s -> %d\n", playUrl.c_str(), code);
  
  if (code == 200) {
    String response = http.getString();
    Serial.println("Game start response: " + response);
    
    StaticJsonDocument<1024> doc;
    DeserializationError error = deserializeJson(doc, response);
    
    if (!error) {
      currentSessionId = doc["sessionId"] | "";
      int newBalance = doc["newBalance"] | currentBalance;
      gameActive = true;
      
      showGameStarted(currentSessionId, newBalance);
      http.end();
      return true;
    }
  } else if (code == 400) {
    String response = http.getString();
    StaticJsonDocument<512> doc;
    if (deserializeJson(doc, response) == DeserializationError::Ok) {
      String errorMsg = doc["error"] | "Game Error";
      showError(errorMsg);
    } else {
      showError("Cannot Start");
    }
  }
  
  http.end();
  return false;
}

bool endGame(String cardId, String sessionId) {
  if (WiFi.status() != WL_CONNECTED) {
    showError("No WiFi!");
    return false;
  }
  
  HTTPClient http;
  String endUrl = String(API_BASE) + "/cards/" + cardId + "/end-game";
  http.begin(endUrl);
  http.addHeader("Content-Type", "application/json");
  
  String payload = "{\"sessionId\":\"" + sessionId + "\"}";
  int code = http.POST(payload);
  
  Serial.printf("POST %s -> %d\n", endUrl.c_str(), code);
  
  if (code == 200) {
    gameActive = false;
    currentSessionId = "";
    showGameEnded();
    http.end();
    return true;
  } else {
    showError("End Game Error");
  }
  
  http.end();
  return false;
}

void loop() {
  // Check for game timeout
  if (gameActive && (millis() - gameStartTime >= GAME_DURATION)) {
    // Game time is up - automatically end game
    Serial.println("Game time expired - ending game session: " + currentSessionId);
    endGame(currentCardId, currentSessionId);
  }
  
  // Update game timer display every second
  if (gameActive) {
    static unsigned long lastTimerUpdate = 0;
    if (millis() - lastTimerUpdate > 1000) { // Update every second
      lastTimerUpdate = millis();
      showGameActive();
    }
  }
  
  // Check for card scan
  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    if (millis() - lastCardScan > DEBOUNCE_DELAY) {
      lastCardScan = millis();
      
      String uid = uidToHex(&rfid.uid);
      Serial.println("Card scanned: " + uid);
      
      // Handle different states based on card scan
      if (currentCardId == uid && !gameActive && canPlay) {
        // Same card scanned again and not in game - start game
        Serial.println("Starting game for card: " + currentCardId);
        startGame(currentCardId);
      } else if (currentCardId != uid) {
        // New card scanned - check balance and eligibility
        if (checkCardBalance(uid)) {
          // Card info displayed by checkCardBalance function
        }
      } else if (gameActive) {
        // Card scanned during active game - show remaining time
        showGameActive();
      } else if (!canPlay) {
        showError("Insufficient Bal");
        delay(2000);
        showCardInfo(currentCardId, currentPlayerName, currentBalance, canPlay);
      }
      
      rfid.PICC_HaltA();
      rfid.PCD_StopCrypto1();
    }
  }
  
  // Auto-refresh card info every 30 seconds if card is present and not gaming
  static unsigned long lastRefresh = 0;
  if (currentCardId.length() > 0 && !gameActive && millis() - lastRefresh > 30000) {
    lastRefresh = millis();
    checkCardBalance(currentCardId);
  }
  
  // WiFi reconnection check
  if (WiFi.status() != WL_CONNECTED) {
    static unsigned long lastReconnectAttempt = 0;
    if (millis() - lastReconnectAttempt > 30000) {
      lastReconnectAttempt = millis();
      Serial.println("Attempting WiFi reconnection...");
      WiFi.disconnect();
      WiFi.begin(WIFI_SSID, WIFI_PASS);
      
      int quickAttempts = 0;
      while (WiFi.status() != WL_CONNECTED && quickAttempts < 10) {
        delay(500);
        quickAttempts++;
      }
      
      if (WiFi.status() == WL_CONNECTED) {
        Serial.println("WiFi reconnected!");
      }
    }
  }
  
  delay(100);
}
