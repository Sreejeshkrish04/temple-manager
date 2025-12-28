const fs = require('fs');
const API_URL = 'http://127.0.0.1:5000/api';

const log = (msg) => {
    console.log(msg);
    fs.appendFileSync('verify_log.txt', typeof msg === 'object' ? JSON.stringify(msg, null, 2) + '\n' : msg + '\n');
};

const verify = async () => {
    fs.writeFileSync('verify_log.txt', ''); // Clear log
    try {
        log('--- Starting Verification ---');
        
        // 1. Get Initial Summary
        const r1 = await fetch(`${API_URL}/summary?year=2024`);
        const initialInfo = await r1.json();
        log('Initial 2024 Summary:');
        log(initialInfo);

        // 2. Add Test Transaction
        const testTx = {
            date: '2024-06-15',
            type: 'income',
            amount: 1000,
            category: 'Test Verification',
            remarks: 'Temp API Test'
        };
        
        log('Adding transaction:');
        log(testTx);
        const r2 = await fetch(`${API_URL}/transactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testTx)
        });
        const createdTx = await r2.json();
        log('Transaction Created: ' + createdTx._id);

        // 3. Get Updated Summary
        const r3 = await fetch(`${API_URL}/summary?year=2024`);
        const updatedInfo = await r3.json();
        log('Updated 2024 Summary:');
        log(updatedInfo);

        // 4. Verify Changes
        let passed = true;
        
        // Income check
        const incomeDiff = updatedInfo.totalIncome - initialInfo.totalIncome;
        if (incomeDiff !== 1000) {
            log(`FAIL: Income did not increase by 1000. Diff: ${incomeDiff}`);
            passed = false;
        } else {
            log('PASS: Income updated correctly');
        }
        
        // Closing Balance check
        const balanceDiff = updatedInfo.closingBalance - initialInfo.closingBalance;
         if (balanceDiff !== 1000) {
            log(`FAIL: Closing Balance did not increase by 1000. Diff: ${balanceDiff}`);
            passed = false;
        } else {
             log('PASS: Closing Balance updated correctly');
        }

        // Opening Balance check
        if (updatedInfo.openingBalance !== initialInfo.openingBalance) {
             log(`FAIL: Opening Balance CHANGED! old: ${initialInfo.openingBalance}, new: ${updatedInfo.openingBalance}`);
             passed = false;
        } else {
             log('PASS: Opening Balance remained stable');
        }

        // 5. Cleanup
        if (createdTx._id) {
            log('Cleaning up transaction...');
            await fetch(`${API_URL}/transactions/${createdTx._id}`, { method: 'DELETE' });
            log('Cleanup Done');
        }

        if (passed) {
            log('✅ verification SUCCESS');
        } else {
            log('❌ verification FAILED');
        }

    } catch (err) {
        log('Error running verification: ' + err);
    }
};

verify();
