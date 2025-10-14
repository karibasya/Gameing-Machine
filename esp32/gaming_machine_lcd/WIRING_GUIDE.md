# ESP32 Gaming Machine with 16x2 LCD - Wiring Guide 🔌

## Components Required
- ESP32 Development Board
- MFRC522 RFID Reader Module
- 16x2 LCD Display with I2C Backpack
- Breadboard and Jumper Wires

## Wiring Connections

### MFRC522 RFID Module
```
MFRC522    →    ESP32
VCC        →    3.3V
GND        →    GND
SDA        →    GPIO 5
SCK        →    GPIO 18
MOSI       →    GPIO 23
MISO       →    GPIO 19
RST        →    GPIO 27
```

### 16x2 LCD with I2C Backpack
```
LCD I2C    →    ESP32
VCC        →    5V (or 3.3V)
GND        →    GND
SDA        →    GPIO 21
SCL        →    GPIO 22
```

### No Button Needed!
Game control is handled entirely through card scanning with automatic timing:
- **First scan**: Check balance
- **Second scan** (same card): Start game (1 minute timer begins)
- **Automatic end**: Game ends after 1 minute

## Pin Summary
| Component | ESP32 Pin | Function |
|-----------|-----------|----------|
| RFID SDA | GPIO 5 | RFID Card Reader |
| RFID RST | GPIO 27 | RFID Reset |
| LCD SDA | GPIO 21 | I2C Data |
| LCD SCL | GPIO 22 | I2C Clock |

## Power Supply
- ESP32: 5V via USB or 3.3V
- LCD: 5V (or 3.3V depending on module)
- RFID: 3.3V

## LCD I2C Address
The default I2C address is `0x27`. If your LCD doesn't work, try these addresses:
- 0x27 (most common)
- 0x3F
- 0x20

To find your LCD address, use an I2C scanner sketch.

## Required Libraries
Install these libraries in Arduino IDE:
```
1. MFRC522 by GithubCommunity
2. LiquidCrystal I2C by Frank de Brabander
3. ArduinoJson by Benoit Blanchon
4. WiFi (built-in)
5. HTTPClient (built-in)
```

## Setup Steps
1. **Wire all components** according to the diagram above
2. **Install libraries** in Arduino IDE
3. **Update WiFi credentials** in the code:
   ```cpp
   const char* WIFI_SSID = "YourWiFiName";
   const char* WIFI_PASS = "YourWiFiPassword";
   ```
4. **Update API base URL** with your computer's IP:
   ```cpp
   const char* API_BASE = "http://YOUR_COMPUTER_IP:5000";
   ```
5. **Upload the code** to ESP32
6. **Start the gaming machine server** on your computer
7. **Test the system** by scanning a card

## How It Works

### 1. **First Card Scan**
- User scans RFID card
- ESP32 sends request to gaming machine server
- LCD shows player name and balance
- Shows "😊READY" if balance ≥₹100, "☹LOW" if insufficient

### 2. **Second Card Scan (Same Card)**
- User scans the same card again
- If balance is sufficient, game starts automatically
- ₹10 deducted from balance
- LCD shows "GAME STARTED" and new balance

### 3. **Game Active (1 Minute Timer)**
- LCD shows "GAME ACTIVE" with countdown timer
- Display shows "Time: XXs left"
- Timer counts down from 60 seconds to 0
- User plays the actual game

### 4. **Automatic Game End**
- After 1 minute, game automatically ends
- ESP32 sends game end request to server
- LCD shows "TIME UP! Game Ended"
- System returns to ready state

## LCD Display Messages

### Ready State
```
Line 1: "Scan Your Card"
Line 2: "To Start Gaming"
```

### Card Scanned (Sufficient Balance)
```
Line 1: "Player Name" or "Card: ID"
Line 2: "Rs.150 😊READY"
```

### Card Scanned (Insufficient Balance)
```
Line 1: "Player Name" or "Card: ID"  
Line 2: "Rs.50 ☹LOW"
```

### Game Started
```
Line 1: "GAME STARTED!"
Line 2: "Balance: Rs.140"
```

### Game Active (with Timer)
```
Line 1: "GAME ACTIVE"
Line 2: "Time: 45s left"
```

### Game Ended (Time Up)
```
Line 1: "TIME UP!"
Line 2: "Game Ended"
```

## Troubleshooting

### LCD Not Working
- Check I2C address (try 0x27, 0x3F, 0x20)
- Verify SDA/SCL connections
- Check power supply (5V vs 3.3V)

### RFID Not Reading
- Check SPI connections
- Ensure 3.3V power supply
- Verify RST pin connection

### WiFi Connection Issues
- Check SSID and password
- Ensure ESP32 is in range
- Try mobile hotspot for testing

### Server Connection Failed
- Verify computer IP address
- Check if gaming machine server is running
- Ensure both devices on same network

## LCD Display Indicators

| Status | LCD Display |
|--------|-------------|
| Ready | "Scan Your Card" / "To Start Gaming" |
| Card OK | "Player Name" / "Rs.XXX 😊READY" |
| Low Balance | "Player Name" / "Rs.XXX ☹LOW" |
| Game Start | "GAME STARTED!" / "Balance: Rs.XXX" |
| Game Active | "GAME ACTIVE" / "Enjoy Playing!" |
| Game End | "GAME ENDED" / "Thank You!" |
| Error | "ERROR!" / "Error Message" |

This setup provides a clean gaming machine interface with LCD display feedback only! 🎮
