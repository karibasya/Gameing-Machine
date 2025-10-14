# 🎮 Complete Gaming Machine Testing Guide

## ✅ **Current Status: READY TO TEST**

Both servers are running and the system test passed successfully!

- ✅ **Gaming Machine Server**: Running on port 5000
- ✅ **Backend Server**: Running on port 4000  
- ✅ **Test Card Created**: `GAMECARD001` with ₹190 balance
- ✅ **Complete Flow Tested**: Card scan → Game start → Timer → Auto end

---

## 🔧 **Phase 1: Hardware Setup (ESP32)**

### **Step 1: Get Your Computer's IP Address**
Your computer IP: **172.25.182.76**

### **Step 2: Update ESP32 Code**
In `esp32/gaming_machine_lcd/gaming_machine_lcd.ino`, update these lines:

```cpp
const char* WIFI_SSID = "Niru";                    // Your WiFi name
const char* WIFI_PASS = "niru@1234";               // Your WiFi password  
const char* API_BASE = "http://172.25.182.76:5000"; // Your computer's IP
```

### **Step 3: Wire the Components**
**Only 3 components needed:**

| Component | ESP32 Pin | Wire Color |
|-----------|-----------|------------|
| **LCD SDA** | GPIO 21 | Blue |
| **LCD SCL** | GPIO 22 | Yellow |
| **LCD VCC** | 5V | Red |
| **LCD GND** | GND | Black |
| **RFID SDA** | GPIO 5 | Green |
| **RFID SCK** | GPIO 18 | White |
| **RFID MOSI** | GPIO 23 | Orange |
| **RFID MISO** | GPIO 19 | Purple |
| **RFID RST** | GPIO 27 | Brown |
| **RFID VCC** | 3.3V | Red |
| **RFID GND** | GND | Black |

### **Step 4: Upload Code to ESP32**
1. Open Arduino IDE
2. Select ESP32 board
3. Upload `gaming_machine_lcd.ino`
4. Open Serial Monitor (115200 baud)

---

## 🎮 **Phase 2: Testing with Real Card Scanning**

### **Expected ESP32 Serial Output:**
```
=== ESP32 Gaming Machine ===
Gaming Machine
Starting...
Connecting WiFi...
WiFi Connected
IP: 172.25.182.xxx
RFID initialized
Ready to scan cards
```

### **Expected LCD Display:**
```
┌────────────────┐
│Scan Your Card  │
│To Start Gaming │
└────────────────┘
```

---

## 📱 **Phase 3: Complete Card Scanning Flow**

### **Test Card Available:**
- **Card ID**: `GAMECARD001`
- **Player**: Test Gamer
- **Balance**: ₹190 (sufficient for gaming)

### **Step-by-Step Testing:**

#### **🔍 Step 1: First Card Scan (Check Balance)**

**👤 USER ACTION:** Place RFID card near the reader

**🖥️ ESP32 Serial Output:**
```
Card scanned: GAMECARD001
Card check response: {"canPlay":true,"balance":190}
```

**📺 LCD Display:**
```
┌────────────────┐
│Test Gamer      │
│Rs.190 😊READY  │
└────────────────┘
```

**🎯 Expected Result:** Green happy face shows card is ready to play

---

#### **🎮 Step 2: Second Card Scan (Start Game)**

**👤 USER ACTION:** Scan the SAME card again

**🖥️ ESP32 Serial Output:**
```
Starting game for card: GAMECARD001
Game start response: {"sessionId":"...","newBalance":180}
```

**📺 LCD Display Sequence:**
```
1. ┌────────────────┐     2. ┌────────────────┐
   │GAME STARTED!   │        │GAME ACTIVE     │
   │Balance: Rs.180 │   →    │Time: 60s left  │
   └────────────────┘        └────────────────┘
```

**🎯 Expected Result:** ₹10 deducted, 1-minute timer starts

---

#### **⏰ Step 3: Game Timer (Automatic)**

**🤖 SYSTEM ACTION:** Timer counts down automatically

**📺 LCD Display Updates Every Second:**
```
┌────────────────┐    ┌────────────────┐    ┌────────────────┐
│GAME ACTIVE     │    │GAME ACTIVE     │    │GAME ACTIVE     │
│Time: 59s left  │ → │Time: 58s left  │ → │Time: 01s left  │
└────────────────┘    └────────────────┘    └────────────────┘
```

**🎯 Expected Result:** Live countdown from 60 to 0 seconds

---

#### **🏁 Step 4: Automatic Game End**

**🤖 SYSTEM ACTION:** Game ends automatically after 1 minute

**🖥️ ESP32 Serial Output:**
```
Game time expired - ending game session: [session_id]
```

**📺 LCD Display:**
```
┌────────────────┐     ┌────────────────┐
│TIME UP!        │  →  │Scan Your Card  │
│Game Ended      │     │To Start Gaming │
└────────────────┘     └────────────────┘
```

**🎯 Expected Result:** Returns to ready state for next player

---

## 🎯 **Phase 4: Server Monitoring**

### **Gaming Machine Server Console:**
Watch for real-time activity:
```
📱 Card Scanned: GAMECARD001
✓ Ready to play - Balance: ₹190

🎮 Game Started!
Player: Test Gamer  
Balance: ₹190 → ₹180
Session ID: 68eec12c...

🏁 Game Ended - Session: 68eec12c...
```

### **Expected Database Changes:**
- ✅ Balance reduced from ₹190 to ₹180
- ✅ "Game Started" entry in card history
- ✅ "Game Ended" entry in card history
- ✅ Game session record created and completed

---

## 🚨 **Troubleshooting Guide**

### **ESP32 Won't Connect to WiFi:**
```
ERROR: WiFi connection failed
```
**Solutions:**
- Check WiFi credentials in code
- Ensure ESP32 is in range
- Try mobile hotspot for testing

### **Card Not Found Error:**
```
ERROR: Card not found
```
**Solutions:**
- Use test card: `GAMECARD001`
- Check if backend server is running
- Verify database connection

### **Server Connection Failed:**
```
ERROR: No WiFi! / Server Error
```
**Solutions:**
- Check computer IP address (172.25.182.76)
- Ensure gaming machine server is running
- Both devices must be on same network

### **LCD Not Working:**
```
Blank display or garbled text
```
**Solutions:**
- Check I2C address (try 0x27, 0x3F, 0x20)
- Verify SDA/SCL connections (GPIO 21, 22)
- Check power supply (5V for LCD)

---

## 🎮 **Complete User Experience**

### **For Players:**
1. **Approach machine** → See "Scan Your Card"
2. **Scan card** → See name and balance
3. **Scan again** → Game starts with timer
4. **Play for 1 minute** → Watch countdown
5. **Time up** → Game ends automatically
6. **Next player** → Machine ready for next card

### **For Operators:**
- Monitor server console for activity
- Check database for transaction records
- View game session statistics
- Manage card balances through backend

---

## 🏁 **Success Criteria**

✅ **ESP32 connects to WiFi**
✅ **LCD shows "Scan Your Card"**  
✅ **Card scan shows balance**
✅ **Second scan starts game**
✅ **Timer counts down from 60s**
✅ **Game ends automatically**
✅ **Balance deducted correctly**
✅ **Returns to ready state**

**Your gaming machine is now fully operational! 🚀**

---

## 📋 **Quick Reference**

- **Test Card ID**: `GAMECARD001`
- **Current Balance**: ₹180 (after one game)
- **Game Cost**: ₹10 per session
- **Game Duration**: 60 seconds
- **Computer IP**: 172.25.182.76
- **Gaming Server**: Port 5000
- **Backend Server**: Port 4000

**Ready to start gaming! 🎮⚡**
