// Complete system test for gaming machine
import fetch from 'node-fetch';

const BACKEND_URL = 'http://localhost:4000';  // Card management
const GAMING_URL = 'http://localhost:5000';   // Gaming machine
const TEST_CARD_ID = 'TESTCARD123';

console.log('🎮 Testing Complete Gaming Machine System...\n');

async function testCompleteSystem() {
  try {
    // Step 1: Check if both servers are running
    console.log('1. Checking servers...');
    
    const backendHealth = await fetch(`${BACKEND_URL}/health`);
    const gamingHealth = await fetch(`${GAMING_URL}/health`);
    
    if (backendHealth.ok && gamingHealth.ok) {
      console.log('✅ Both servers are running');
      const backendData = await backendHealth.json();
      const gamingData = await gamingHealth.json();
      console.log(`   Backend: ${backendData.status} | Gaming: ${gamingData.service}`);
    } else {
      console.log('❌ One or both servers are not responding');
      return;
    }

    // Step 2: Create/Register a test card in the main system
    console.log('\n2. Creating test card...');
    const createResponse = await fetch(`${BACKEND_URL}/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cardId: TEST_CARD_ID,
        player: {
          name: 'Test Player',
          phone: '1234567890'
        },
        balance: 0
      })
    });

    if (createResponse.ok || createResponse.status === 409) {
      console.log('✅ Test card ready');
    } else {
      console.log('❌ Failed to create test card');
    }

    // Step 3: Recharge the card with sufficient balance
    console.log('\n3. Recharging card...');
    const rechargeResponse = await fetch(`${BACKEND_URL}/cards/${TEST_CARD_ID}/recharge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: 200 })
    });

    if (rechargeResponse.ok) {
      const rechargeData = await rechargeResponse.json();
      console.log(`✅ Card recharged: Balance = ₹${rechargeData.balance}`);
    } else {
      console.log('❌ Failed to recharge card');
      return;
    }

    // Step 4: Test gaming machine card check
    console.log('\n4. Testing gaming machine card check...');
    const checkResponse = await fetch(`${GAMING_URL}/cards/${TEST_CARD_ID}/check`);
    
    if (checkResponse.ok) {
      const checkData = await checkResponse.json();
      console.log('✅ Gaming machine card check successful:');
      console.log(`   Player: ${checkData.player.name}`);
      console.log(`   Balance: ₹${checkData.balance}`);
      console.log(`   Can Play: ${checkData.canPlay ? 'YES' : 'NO'}`);
      console.log(`   Message: ${checkData.message}`);

      // Step 5: Test game start
      if (checkData.canPlay) {
        console.log('\n5. Testing game start...');
        const playResponse = await fetch(`${GAMING_URL}/cards/${TEST_CARD_ID}/play`, {
          method: 'POST'
        });

        if (playResponse.ok) {
          const playData = await playResponse.json();
          console.log('✅ Game started successfully:');
          console.log(`   Session ID: ${playData.sessionId}`);
          console.log(`   New Balance: ₹${playData.newBalance}`);
          console.log(`   Cost Deducted: ₹${playData.gameCost}`);

          // Step 6: Test game end
          console.log('\n6. Testing game end...');
          const endResponse = await fetch(`${GAMING_URL}/cards/${TEST_CARD_ID}/end-game`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId: playData.sessionId })
          });

          if (endResponse.ok) {
            const endData = await endResponse.json();
            console.log('✅ Game ended successfully:');
            console.log(`   Session completed: ${endData.sessionId}`);
          } else {
            console.log('❌ Game end failed');
          }
        } else {
          const error = await playResponse.json();
          console.log('❌ Game start failed:', error.error);
        }
      } else {
        console.log('\n⚠️  Cannot test game - insufficient balance');
      }
    } else {
      console.log('❌ Gaming machine card check failed');
    }

    // Step 7: Test ESP32 scan simulation
    console.log('\n7. Testing ESP32 scan simulation...');
    const scanResponse = await fetch(`${GAMING_URL}/esp/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardId: TEST_CARD_ID })
    });

    if (scanResponse.ok) {
      const scanData = await scanResponse.json();
      console.log('✅ ESP32 scan simulation successful:');
      console.log(`   Card ID: ${scanData.cardId || TEST_CARD_ID}`);
      console.log(`   Balance: ₹${scanData.balance}`);
      console.log(`   Can Play: ${scanData.canPlay ? 'YES' : 'NO'}`);
    } else {
      console.log('❌ ESP32 scan simulation failed');
    }

  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

// LCD Display simulation
function showLCDStates() {
  console.log('\n📺 Expected LCD Display States:');
  console.log('\n🔄 Ready State:');
  console.log('┌────────────────┐');
  console.log('│Scan Your Card  │');
  console.log('│To Start Gaming │');
  console.log('└────────────────┘');

  console.log('\n✅ Card Scanned (Good Balance):');
  console.log('┌────────────────┐');
  console.log('│Test Player     │');
  console.log('│Rs.200 😊READY  │');
  console.log('└────────────────┘');

  console.log('\n🎮 Game Started:');
  console.log('┌────────────────┐');
  console.log('│GAME STARTED!   │');
  console.log('│Balance: Rs.190 │');
  console.log('└────────────────┘');

  console.log('\n🎯 Game Active:');
  console.log('┌────────────────┐');
  console.log('│GAME ACTIVE     │');
  console.log('│Enjoy Playing!  │');
  console.log('└────────────────┘');

  console.log('\n🏁 Game Ended:');
  console.log('┌────────────────┐');
  console.log('│GAME ENDED      │');
  console.log('│Thank You!      │');
  console.log('└────────────────┘');
}

async function runCompleteTest() {
  await testCompleteSystem();
  showLCDStates();
  
  console.log('\n🔧 Next Steps for ESP32:');
  console.log('1. Update WiFi credentials in gaming_machine_lcd.ino');
  console.log('2. Update API_BASE with your computer\'s IP address');
  console.log('3. Wire the 16x2 LCD, RFID reader, button, LEDs, and buzzer');
  console.log('4. Upload the code to ESP32');
  console.log('5. Open Serial Monitor to see debug messages');
  console.log('6. Scan the test card and press button to play!');
  
  console.log('\n✅ System Test Complete!');
  console.log(`🎮 Test Card ID: ${TEST_CARD_ID}`);
  console.log('💡 Use this card ID for testing with ESP32');
}

runCompleteTest().catch(console.error);
