# Gaming Machine with LCD Display 🎮

A gaming machine system that integrates with your existing card management system. Users scan RFID cards and interact with a 16x2 LCD display to check balance and play games with automatic balance deduction.

## Features

- **16x2 LCD Display**: Shows card info, balance, and game status
- **RFID Card Scanning**: ESP32 with MFRC522 for card reading
- **Card Balance Verification**: Checks if card has sufficient balance (≥ ₹100) before allowing gameplay
- **Automatic Balance Deduction**: Deducts game cost (₹10) when user starts playing
- **Game Session Management**: Tracks active game sessions and prevents multiple concurrent games
- **Visual & Audio Feedback**: LEDs and buzzer for status indication
- **Push Button Control**: Physical button to start/end games
- **Database Integration**: Uses the same MongoDB database as your card management system

## Requirements

- Node.js 16+
- MongoDB connection (uses existing database)
- Card must be registered in the main card system first

## Installation

1. Install dependencies:
```bash
npm install
```

2. Environment variables are already configured in `.env`:
```env
MONGODB_URI=your_mongodb_connection_string
PORT=5000
GAME_COST=10
THRESHOLD_BALANCE=100
```

## Usage

### Start the Gaming Machine Server

```bash
npm start
```

The server will start on `http://localhost:5000`

### ESP32 with LCD Display

1. **Wire the ESP32** according to the wiring guide in `esp32/gaming_machine_lcd/WIRING_GUIDE.md`
2. **Update the Arduino code** with your WiFi credentials and computer's IP address
3. **Upload the code** to ESP32: `esp32/gaming_machine_lcd/gaming_machine_lcd.ino`

## API Endpoints

### Check Card Eligibility
```http
GET /cards/:cardId/check
```
Returns card balance and eligibility to play.

**Response:**
```json
{
  "cardId": "CARD123",
  "balance": 150,
  "canPlay": true,
  "threshold": 100,
  "gameCost": 10,
  "player": { "name": "John Doe" },
  "message": "Welcome John Doe! You can enjoy the game. Balance: ₹150"
}
```

### Start Game
```http
POST /cards/:cardId/play
```
Starts a game session and deducts balance.

**Response:**
```json
{
  "cardId": "CARD123",
  "sessionId": "session_id",
  "newBalance": 140,
  "gameCost": 10,
  "message": "Game started! ₹10 deducted. New balance: ₹140. Enjoy your game!"
}
```

### End Game
```http
POST /cards/:cardId/end-game
```
**Body:**
```json
{
  "sessionId": "session_id"
}
```

### ESP32 Card Scan
```http
POST /esp/scan
```
**Body:**
```json
{
  "cardId": "CARD123"
}
```

### WebSocket Connection
Connect to `ws://localhost:5000/ws` for real-time updates.

## Game Flow

1. **Card Scan**: User scans their card
2. **Balance Check**: System verifies balance ≥ ₹100
3. **Game Start**: If eligible, user can tap to start game
4. **Balance Deduction**: ₹10 is deducted from card balance
5. **Game Session**: Active session is created and tracked
6. **Game End**: Session is marked as completed

## Console Messages

The system provides colored console output:
- 🟢 **Green**: Successful operations, sufficient balance
- 🔴 **Red**: Errors, insufficient balance
- 🔵 **Blue**: Information, card scans
- 🟡 **Yellow**: Warnings, balance amounts
- 🟣 **Magenta**: Game completion

## Integration with Main System

This gaming machine uses the same MongoDB database and card schema as your main card management system. Cards must be registered and recharged through the main system before they can be used for gaming.

## Error Handling

- **Card Not Found**: Returns error message asking to register card first
- **Insufficient Balance**: Shows current balance and required amount
- **Active Game Session**: Prevents starting new game if one is already active
- **Database Errors**: Graceful error handling with user-friendly messages

## Configuration

- **GAME_COST**: Amount deducted per game (default: ₹10)
- **THRESHOLD_BALANCE**: Minimum balance required to play (default: ₹100)
- **PORT**: Server port (default: 5000)

## Monitoring

- View active game sessions in real-time
- Track balance deductions in card history
- WebSocket events for live monitoring
- Console logging with timestamps and colors
