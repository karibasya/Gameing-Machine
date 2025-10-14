# Project Structure 📁

## Clean Project Layout

```
counter/
├── backend/                    # Original Node.js backend (port 4000)
│   ├── src/
│   │   ├── db.js              # Database models
│   │   └── index.js           # Card management server
│   ├── .env                   # Database connection
│   └── package.json
│
├── backend-python/            # Python FastAPI backend (alternative)
│   ├── app/
│   │   ├── main.py           # FastAPI server
│   │   ├── mongo.py          # MongoDB connection
│   │   └── ws.py             # WebSocket manager
│   └── requirements.txt
│
├── gaming-machine/            # Gaming machine server (port 5000)
│   ├── src/
│   │   ├── db.js             # Database models (same schema)
│   │   └── index.js          # Gaming machine API server
│   ├── .env                  # Configuration
│   ├── package.json
│   └── README.md
│
└── esp32/
    ├── rfid_post/            # Original RFID scanner code
    │   └── rfid_post.ino
    └── gaming_machine_lcd/   # Gaming machine with LCD display
        ├── gaming_machine_lcd.ino
        └── WIRING_GUIDE.md
```

## System Components

### 1. **Card Management System** (backend/)
- **Purpose**: Register cards, recharge balance, manage players
- **Port**: 4000
- **Usage**: Admin interface for card operations

### 2. **Gaming Machine System** (gaming-machine/)
- **Purpose**: Handle game sessions, balance deduction
- **Port**: 5000  
- **Usage**: ESP32 connects to this for gaming operations

### 3. **ESP32 Gaming Device** (esp32/gaming_machine_lcd/)
- **Purpose**: Physical gaming machine interface
- **Components**: LCD display, RFID reader, button, LEDs, buzzer
- **Usage**: Users scan cards and play games

## Workflow

```
1. Admin uses backend (port 4000) to:
   - Register new cards
   - Recharge card balances
   - Manage player information

2. Gaming machine server (port 5000) handles:
   - Card balance verification
   - Game session management
   - Balance deduction

3. ESP32 device provides:
   - Card scanning interface
   - LCD display for user feedback
   - Physical button for game control
   - Audio/visual status indicators
```

## Database

- **Single MongoDB database** shared by both systems
- **Card schema**: ID, balance, player info, history
- **Game sessions**: Tracked separately for gaming machine

## Key Features

✅ **Removed unnecessary files**:
- Web frontend interfaces
- Test scripts
- Console interface
- Extra documentation

✅ **Clean structure**:
- Essential server files only
- Minimal dependencies
- Clear separation of concerns

✅ **Production ready**:
- Optimized for ESP32 + LCD usage
- No web interface overhead
- Streamlined codebase
