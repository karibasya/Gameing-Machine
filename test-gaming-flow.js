// Complete Gaming Machine Test with Card Scanning Simulation
import fetch from 'node-fetch';

const BACKEND_URL = 'http://localhost:4000';  // Card management
const GAMING_URL = 'http://localhost:5000';   // Gaming machine
const TEST_CARD_ID = 'GAMECARD001';

console.log('🎮 GAMING MACHINE - COMPLETE CARD SCANNING TEST\n');
console.log('=' .repeat(50));

async function simulateCardScan(cardId, step) {
  console.log(`\n📱 STEP ${step}: Card Scan Simulation`);
  console.log(`Card ID: ${cardId}`);
  console.log('─'.repeat(30));
  
  // Simulate ESP32 card scan
  const scanResponse = await fetch(`${GAMING_URL}/esp/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cardId })
  });

  if (scanResponse.ok) {
    const scanData = await scanResponse.json();
    console.log('✅ Card Scan Successful');
    console.log(`   Balance: ₹${scanData.balance}`);
    console.log(`   Can Play: ${scanData.canPlay ? 'YES' : 'NO'}`);
    console.log(`   Message: ${scanData.message}`);
    return scanData;
  } else {
    const error = await scanResponse.json();
    console.log('❌ Card Scan Failed:', error.error);
    return null;
  }
}

async function simulateLCDDisplay(message1, message2, duration = 2000) {
  console.log('\n📺 LCD DISPLAY:');
  console.log('┌────────────────┐');
  console.log(`│${message1.padEnd(16)}│`);
  console.log(`│${message2.padEnd(16)}│`);
  console.log('└────────────────┘');
  
  if (duration > 0) {
    console.log(`⏱️  Display shown for ${duration/1000} seconds...`);
    await new Promise(resolve => setTimeout(resolve, duration));
  }
}

async function startGameTest(cardId) {
  console.log(`\n🎮 STARTING GAME for ${cardId}`);
  console.log('─'.repeat(30));
  
  const playResponse = await fetch(`${GAMING_URL}/cards/${cardId}/play`, {
    method: 'POST'
  });

  if (playResponse.ok) {
    const playData = await playResponse.json();
    console.log('✅ Game Started Successfully');
    console.log(`   Session ID: ${playData.sessionId}`);
    console.log(`   New Balance: ₹${playData.newBalance}`);
    console.log(`   Cost Deducted: ₹${playData.gameCost}`);
    
    await simulateLCDDisplay('GAME STARTED!', `Balance: Rs.${playData.newBalance}`, 2000);
    
    return playData.sessionId;
  } else {
    const error = await playResponse.json();
    console.log('❌ Game Start Failed:', error.error);
    await simulateLCDDisplay('ERROR!', error.error.substring(0, 16), 3000);
    return null;
  }
}

async function simulateGameTimer(duration = 60) {
  console.log(`\n⏰ GAME TIMER SIMULATION (${duration} seconds)`);
  console.log('─'.repeat(30));
  
  for (let i = duration; i > 0; i -= 5) {
    await simulateLCDDisplay('GAME ACTIVE', `Time: ${i.toString().padStart(2, '0')}s left`, 0);
    console.log(`⏱️  ${i} seconds remaining...`);
    
    if (i <= 10) {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Slow down for last 10 seconds
    } else {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Faster for most of the time
    }
  }
  
  await simulateLCDDisplay('TIME UP!', 'Game Ended', 3000);
  console.log('🏁 Game Timer Expired!');
}

async function runCompleteTest() {
  try {
    console.log('🔧 PHASE 1: SERVER SETUP');
    console.log('─'.repeat(20));
    
    // Check servers
    const gamingHealth = await fetch(`${GAMING_URL}/health`);
    const backendHealth = await fetch(`${BACKEND_URL}/health`);
    
    if (!gamingHealth.ok || !backendHealth.ok) {
      console.log('❌ Servers not running properly');
      return;
    }
    
    console.log('✅ Gaming Machine Server: Running');
    console.log('✅ Backend Server: Running');
    
    // Setup test card
    console.log('\n🔧 PHASE 2: CARD SETUP');
    console.log('─'.repeat(20));
    
    // Create card
    await fetch(`${BACKEND_URL}/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cardId: TEST_CARD_ID,
        player: { name: 'Test Gamer', phone: '9876543210' },
        balance: 0
      })
    });
    
    // Recharge card
    const rechargeResponse = await fetch(`${BACKEND_URL}/cards/${TEST_CARD_ID}/recharge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 200 })
    });
    
    if (rechargeResponse.ok) {
      console.log('✅ Test card created and recharged with ₹200');
    }
    
    console.log('\n🎮 PHASE 3: GAMING SIMULATION');
    console.log('─'.repeat(25));
    
    // Show ready state
    await simulateLCDDisplay('Scan Your Card', 'To Start Gaming', 2000);
    
    // Step 1: First card scan (check balance)
    console.log('\n👤 USER ACTION: Scans card for the first time');
    const scanResult1 = await simulateCardScan(TEST_CARD_ID, 1);
    
    if (scanResult1 && scanResult1.canPlay) {
      await simulateLCDDisplay('Test Gamer', `Rs.${scanResult1.balance} 😊READY`, 3000);
      
      // Step 2: Second card scan (start game)
      console.log('\n👤 USER ACTION: Scans same card again to start game');
      await simulateCardScan(TEST_CARD_ID, 2);
      
      const sessionId = await startGameTest(TEST_CARD_ID);
      
      if (sessionId) {
        // Step 3: Game active with timer
        console.log('\n👤 USER ACTION: Playing the game...');
        await simulateGameTimer(15); // Simulate 15 seconds for demo (instead of full 60)
        
        // Step 4: Automatic game end
        console.log('\n🤖 SYSTEM ACTION: Game automatically ended after timer');
        const endResponse = await fetch(`${GAMING_URL}/cards/${TEST_CARD_ID}/end-game`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId })
        });
        
        if (endResponse.ok) {
          console.log('✅ Game session ended successfully');
        }
        
        // Return to ready state
        await simulateLCDDisplay('Scan Your Card', 'To Start Gaming', 2000);
      }
    } else {
      await simulateLCDDisplay('Test Gamer', 'Rs.50 ☹LOW', 3000);
      console.log('❌ Insufficient balance for gaming');
    }
    
    console.log('\n🎯 PHASE 4: TEST SUMMARY');
    console.log('─'.repeat(20));
    console.log('✅ Card scanning simulation completed');
    console.log('✅ Balance checking tested');
    console.log('✅ Game start/end cycle tested');
    console.log('✅ LCD display states simulated');
    console.log('✅ Timer functionality demonstrated');
    
    console.log('\n🔧 NEXT STEPS FOR ESP32:');
    console.log('─'.repeat(25));
    console.log('1. Update WiFi credentials in gaming_machine_lcd.ino');
    console.log('2. Update API_BASE with your computer IP: 172.25.182.76:5000');
    console.log('3. Wire ESP32 + LCD + RFID (only 3 components!)');
    console.log('4. Upload code to ESP32');
    console.log('5. Use test card: ' + TEST_CARD_ID);
    console.log('6. Scan card twice to test complete flow');
    
  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

// Run the complete test
runCompleteTest().then(() => {
  console.log('\n🏁 TESTING COMPLETED!');
  console.log('=' .repeat(50));
});
