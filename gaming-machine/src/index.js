import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import http from 'http';
import { WebSocketServer } from 'ws';
import dotenv from 'dotenv';
import chalk from 'chalk';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectMongo, Card, GameSession } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
const PORT = process.env.PORT || 5000;
const GAME_COST = Number(process.env.GAME_COST) || 10;
const THRESHOLD_BALANCE = Number(process.env.THRESHOLD_BALANCE) || 100;

async function getCard(cardId) {
  const card = await Card.findById(cardId).exec();
  if (!card) {
    throw new Error(`Card ${cardId} not found. Please register the card first.`);
  }
  return card;
}

function pushHistory(cardDoc, entry) {
  const enriched = { title: entry.title, meta: new Date().toISOString(), amount: entry.amount ?? '' };
  cardDoc.history.unshift(enriched);
  if (cardDoc.history.length > 50) cardDoc.history = cardDoc.history.slice(0, 50);
  return enriched;
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Gaming machine server - LCD display only (no web frontend needed)

app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString(), service: 'gaming-machine' });
});

// Check card balance and eligibility
app.get('/cards/:cardId/check', async (req, res) => {
  try {
    const card = await getCard(req.params.cardId);
    const canPlay = card.balance >= THRESHOLD_BALANCE;
    
    const response = {
      cardId: card._id,
      balance: card.balance,
      canPlay,
      threshold: THRESHOLD_BALANCE,
      gameCost: GAME_COST,
      player: card.player,
      message: canPlay 
        ? `Welcome ${card.player.name || 'Player'}! You can enjoy the game. Balance: ₹${card.balance}`
        : `Insufficient balance! Current: ₹${card.balance}, Required: ₹${THRESHOLD_BALANCE}. Please recharge your card.`
    };

    // Broadcast the card check event
    broadcast({ 
      type: 'card_check', 
      data: response 
    });

    console.log(chalk.blue(`Card Check: ${card._id}`));
    console.log(canPlay 
      ? chalk.green(`✓ Can play - Balance: ₹${card.balance}`) 
      : chalk.red(`✗ Insufficient balance - Current: ₹${card.balance}, Required: ₹${THRESHOLD_BALANCE}`)
    );

    res.json(response);
  } catch (error) {
    console.log(chalk.red(`Card check failed: ${error.message}`));
    res.status(404).json({ 
      error: error.message,
      canPlay: false,
      message: 'Card not found. Please register the card first.'
    });
  }
});

// Start a game session and deduct balance
app.post('/cards/:cardId/play', async (req, res) => {
  try {
    const card = await getCard(req.params.cardId);
    
    // Check if card has sufficient balance
    if (card.balance < THRESHOLD_BALANCE) {
      return res.status(400).json({
        error: 'Insufficient balance',
        balance: card.balance,
        required: THRESHOLD_BALANCE,
        message: `Insufficient balance! Current: ₹${card.balance}, Required: ₹${THRESHOLD_BALANCE}. Please recharge your card.`
      });
    }

    // Check for active game session
    const activeSession = await GameSession.findOne({ 
      cardId: card._id, 
      status: 'active' 
    }).exec();

    if (activeSession) {
      return res.status(400).json({
        error: 'Game already in progress',
        sessionId: activeSession._id,
        message: 'You already have an active game session. Please finish the current game first.'
      });
    }

    // Deduct balance and create game session
    card.balance -= GAME_COST;
    const historyItem = pushHistory(card, { 
      title: 'Game Started', 
      amount: `-₹ ${GAME_COST}` 
    });
    
    await card.save();

    // Create new game session
    const gameSession = new GameSession({
      cardId: card._id,
      gameCost: GAME_COST,
      status: 'active'
    });
    await gameSession.save();

    const response = {
      cardId: card._id,
      sessionId: gameSession._id,
      newBalance: card.balance,
      gameCost: GAME_COST,
      player: card.player,
      message: `Game started! ₹${GAME_COST} deducted. New balance: ₹${card.balance}. Enjoy your game!`
    };

    // Broadcast game start event
    broadcast({ 
      type: 'game_start', 
      data: response 
    });

    console.log(chalk.green(`🎮 Game Started!`));
    console.log(chalk.blue(`Player: ${card.player.name || 'Unknown'}`));
    console.log(chalk.yellow(`Balance: ₹${card.balance + GAME_COST} → ₹${card.balance}`));
    console.log(chalk.cyan(`Session ID: ${gameSession._id}`));

    res.json(response);
  } catch (error) {
    console.log(chalk.red(`Game start failed: ${error.message}`));
    res.status(404).json({ 
      error: error.message,
      message: 'Failed to start game. Please try again.'
    });
  }
});

// End a game session
app.post('/cards/:cardId/end-game', async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    const gameSession = await GameSession.findById(sessionId).exec();
    if (!gameSession) {
      return res.status(404).json({ error: 'Game session not found' });
    }

    if (gameSession.status !== 'active') {
      return res.status(400).json({ error: 'Game session is not active' });
    }

    // End the game session
    gameSession.status = 'completed';
    gameSession.endTime = new Date();
    await gameSession.save();

    // Add history entry
    const card = await getCard(req.params.cardId);
    const historyItem = pushHistory(card, { 
      title: 'Game Ended', 
      amount: '' 
    });
    await card.save();

    const response = {
      cardId: card._id,
      sessionId: gameSession._id,
      duration: gameSession.endTime - gameSession.startTime,
      message: 'Game session ended successfully!'
    };

    // Broadcast game end event
    broadcast({ 
      type: 'game_end', 
      data: response 
    });

    console.log(chalk.magenta(`🏁 Game Ended - Session: ${gameSession._id}`));

    res.json(response);
  } catch (error) {
    console.log(chalk.red(`Game end failed: ${error.message}`));
    res.status(500).json({ 
      error: error.message,
      message: 'Failed to end game session.'
    });
  }
});

// Get active game sessions
app.get('/sessions/active', async (req, res) => {
  try {
    const activeSessions = await GameSession.find({ status: 'active' })
      .sort({ startTime: -1 })
      .exec();
    
    res.json({ sessions: activeSessions, count: activeSessions.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ESP32 card scan endpoint
app.post('/esp/scan', async (req, res) => {
  const { cardId } = req.body || {};
  if (!cardId) return res.status(400).json({ message: 'cardId required' });
  
  try {
    const card = await getCard(cardId);
    const canPlay = card.balance >= THRESHOLD_BALANCE;
    
    const payload = { 
      type: 'scan', 
      data: { 
        cardId,
        balance: card.balance,
        canPlay,
        player: card.player,
        message: canPlay 
          ? `Welcome ${card.player.name || 'Player'}! Ready to play!`
          : `Insufficient balance! Please recharge your card.`
      } 
    };
    
    broadcast(payload);
    
    console.log(chalk.cyan(`📱 Card Scanned: ${cardId}`));
    console.log(canPlay 
      ? chalk.green(`✓ Ready to play`) 
      : chalk.red(`✗ Needs recharge`)
    );
    
    res.json({ ok: true, ...payload.data });
  } catch (error) {
    console.log(chalk.red(`Scan failed: ${error.message}`));
    broadcast({ 
      type: 'scan_error', 
      data: { cardId, error: error.message } 
    });
    res.status(404).json({ ok: false, error: error.message });
  }
});

const server = http.createServer(app);

// WebSocket server for real-time updates
const wss = new WebSocketServer({ noServer: true });
const clients = new Set();

server.on('upgrade', (req, socket, head) => {
  if (req.url !== '/ws') {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(chalk.blue('🔌 Client connected to gaming machine'));
  
  ws.on('close', () => {
    clients.delete(ws);
    console.log(chalk.blue('🔌 Client disconnected from gaming machine'));
  });
  
  ws.on('message', async (msg) => {
    try {
      const data = JSON.parse(String(msg));
      if (data && data.type === 'scan' && data.data?.cardId) {
        // Handle WebSocket card scan
        const cardId = data.data.cardId;
        try {
          const card = await getCard(cardId);
          const canPlay = card.balance >= THRESHOLD_BALANCE;
          
          broadcast({ 
            type: 'scan', 
            data: { 
              cardId,
              balance: card.balance,
              canPlay,
              player: card.player
            } 
          });
        } catch (error) {
          broadcast({ 
            type: 'scan_error', 
            data: { cardId, error: error.message } 
          });
        }
      }
    } catch (_) {}
  });
});

function broadcast(obj) {
  const json = JSON.stringify(obj);
  for (const ws of clients) {
    if (ws.readyState === 1) {
      ws.send(json);
    }
  }
}

async function start() {
  const uri = process.env.MONGODB_URI;
  await connectMongo(uri);
  
  server.listen(PORT, () => {
    console.log(chalk.green.bold(`🎮 Gaming Machine Server Started!`));
    console.log(chalk.blue(`📡 Server: http://localhost:${PORT}`));
    console.log(chalk.blue(`🔌 WebSocket: ws://localhost:${PORT}/ws`));
    console.log(chalk.yellow(`💰 Game Cost: ₹${GAME_COST}`));
    console.log(chalk.yellow(`🎯 Threshold Balance: ₹${THRESHOLD_BALANCE}`));
    console.log(chalk.gray('─'.repeat(50)));
    console.log(chalk.cyan('Ready to accept card scans! 🚀'));
  });
}

start().catch((err) => {
  console.error(chalk.red('Failed to start gaming machine server:'), err);
  process.exit(1);
});
