# PlayCard System

A comprehensive RFID-based card management solution for gaming, events, or payment systems. This system integrates hardware RFID readers with a modern web-based management interface.

## 🎯 System Overview

The PlayCard system is a complete RFID card management solution consisting of:
- **ESP32 RFID Reader**: Hardware component for scanning RFID cards
- **Backend Server**: Node.js/Express server handling business logic and data persistence
- **Web Frontend**: Admin dashboard and user interface for card management
- **MongoDB Database**: Persistent storage for cards, players, and transaction history

## 🏗️ Architecture

```
ESP32 RFID Reader → HTTP POST → Backend Server ← WebSocket ← Web Frontend
                                      ↓
                               MongoDB Database
```

**Component Responsibilities:**
- **ESP32**: Scans RFID cards and sends card IDs to the backend
- **Backend Server**: Processes transactions, manages player data, broadcasts updates
- **Web Frontend**: Provides admin interface for card management and monitoring
- **Database**: Stores card balances, player information, and transaction history

## 📁 Project Structure

```
PlayCard/
├── backend/           # Node.js Express server
│   ├── src/          # Server source code
│   ├── package.json  # Dependencies and scripts
│   ├── .env          # Environment configuration
│   └── README.md     # Backend documentation
├── frontend/         # Web application
│   ├── assets/       # CSS, JS, and static files
│   ├── src/          # React/TypeScript components
│   ├── *.html        # HTML pages
│   └── README.md     # Frontend documentation
├── esp32/           # ESP32 RFID reader code
│   └── rfid_post/   # Arduino sketch
├── backend-python/  # Legacy Python backend (preserved)
└── README.md        # This file
```

## ✨ Features

- **RFID Card Management**: Create, update, and track RFID card balances
- **Player Management**: Associate players with cards including contact information
- **Real-time Updates**: WebSocket integration for live scan notifications
- **Transaction History**: Complete audit trail of all card activities
- **Admin Search**: Advanced search functionality by card ID, player name, or phone
- **RESTful API**: Comprehensive REST endpoints for all operations
- **MongoDB Integration**: Persistent data storage with automatic card creation
- **CORS Support**: Cross-origin resource sharing for web client integration

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **MongoDB** (local installation or cloud service like MongoDB Atlas)
- **ESP32** with MFRC522 RFID module (for hardware integration)

## 🚀 Quick Start

### 1. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your MongoDB connection string

# Start development server
npm run dev
```

### 2. Frontend Setup
```bash
# Navigate to frontend directory
cd frontend

# Open in browser or serve with a web server
# For development, you can use:
python -m http.server 8080
# OR
npx serve .
```

### 3. ESP32 Setup
```bash
# Navigate to ESP32 directory
cd esp32/rfid_post

# Open rfid_post.ino in Arduino IDE
# Update WiFi credentials and server IP
# Upload to ESP32 with MFRC522 RFID module
```

## ⚙️ Configuration

### Backend Configuration
Create a `.env` file in the `backend/` directory:

```env
# Database Configuration
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/playcard?retryWrites=true&w=majority

# Server Configuration
PORT=4000
NODE_ENV=development
```

### ESP32 Configuration
Update the following in `esp32/rfid_post/rfid_post.ino`:
- `WIFI_SSID`: Your WiFi network name
- `WIFI_PASS`: Your WiFi password  
- `API_BASE`: Your backend server URL (e.g., `http://192.168.1.100:4000`)

## 🏃‍♂️ Running the System

### Backend Server
```bash
cd backend

# Development mode (auto-restart on changes)
npm run dev

# Production mode
npm start
```

### Frontend Application
```bash
cd frontend

# Serve with Python
python -m http.server 8080

# OR serve with Node.js
npx serve . -p 8080

# OR open index.html directly in browser
```

**Access Points:**
- Backend API: `http://localhost:4000`
- WebSocket: `ws://localhost:4000/ws`
- Frontend: `http://localhost:8080`

## 📡 API Documentation

### Health Check
```http
GET /health
```
**Response:** `200 OK` - Server health status

### Card Operations

#### Get Card Information
```http
GET /cards/:cardId
```
**Response:**
```json
{
  "_id": "abc123",
  "balance": 150,
  "status": "active",
  "player": {
    "name": "John Doe",
    "phone": "+1234567890",
    "notes": "Regular customer"
  },
  "history": [...]
}
```

#### Get Card History
```http
GET /cards/:cardId/history
```
**Response:** Array of transaction history entries

#### Recharge Card
```http
POST /cards/:cardId/recharge
Content-Type: application/json

{
  "amount": 100
}
```

#### Update Player Information
```http
PUT /cards/:cardId/player
Content-Type: application/json

{
  "name": "John Doe",
  "phone": "+1234567890",
  "notes": "VIP customer"
}
```

### ESP32 Integration

#### RFID Scan Endpoint
```http
POST /esp/scan
Content-Type: application/json

{
  "cardId": "abc123"
}
```
*This endpoint is called by ESP32 devices when an RFID card is scanned*

### Admin Operations

#### Search Cards/Players
```http
GET /admin/search?type={id|name|phone}&query={searchTerm}
```
**Parameters:**
- `type`: Search type (id, name, or phone)
- `query`: Search term

## 🔄 WebSocket Events

The server broadcasts real-time events via WebSocket:

**Connection:** `ws://localhost:4000/ws`

**Events:**
- `card_scanned`: Triggered when ESP32 scans a card
- `balance_updated`: Triggered when card balance changes
- `player_updated`: Triggered when player information is modified

## 🧪 Testing

### Quick API Tests
```bash
# Health check
curl http://localhost:4000/health

# Get card information
curl http://localhost:4000/cards/ABC123

# Simulate ESP32 scan
curl -X POST http://localhost:4000/esp/scan \
  -H "Content-Type: application/json" \
  -d '{"cardId":"ABC123"}'

# Recharge card
curl -X POST http://localhost:4000/cards/ABC123/recharge \
  -H "Content-Type: application/json" \
  -d '{"amount":50}'
```

### WebSocket Testing
Use a WebSocket client or browser console:
```javascript
const ws = new WebSocket('ws://localhost:4000/ws');
ws.onmessage = (event) => console.log('Received:', event.data);
```

## 🚀 Deployment

### Production Setup

1. **Environment Configuration:**
   ```bash
   NODE_ENV=production
   PORT=4000
   MONGODB_URI=your_production_mongodb_uri
   ```

2. **Process Management (PM2):**
   ```bash
   npm install -g pm2
   pm2 start src/index.js --name playcard-backend
   pm2 startup
   pm2 save
   ```

3. **Reverse Proxy (Nginx):**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:4000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 🛠️ Troubleshooting

### Common Issues

**MongoDB Connection Failed:**
- Verify `MONGODB_URI` in `.env` file
- Check network connectivity to MongoDB server
- Ensure database user has proper permissions

**ESP32 Cannot Connect:**
- Verify server is running on correct port
- Check firewall settings
- Ensure ESP32 and server are on same network

**WebSocket Connection Issues:**
- Verify WebSocket endpoint: `ws://localhost:4000/ws`
- Check for proxy/firewall blocking WebSocket connections
- Test with simple WebSocket client first

**Port Already in Use:**
```bash
# Find process using port 4000
netstat -ano | findstr :4000
# Kill the process or change PORT in .env
```

## 📝 Development Roadmap

### Immediate Improvements
- [ ] Input validation with Joi/Zod
- [ ] Rate limiting and security middleware
- [ ] Comprehensive error handling
- [ ] API response standardization

### Future Enhancements
- [ ] Authentication and authorization
- [ ] Transaction pagination
- [ ] Database backup strategies
- [ ] Monitoring and logging integration
- [ ] Multi-tenant support
- [ ] Mobile app API endpoints

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For technical support or questions:
- Create an issue in the repository
- Check the troubleshooting section above
- Review the API documentation for proper usage
