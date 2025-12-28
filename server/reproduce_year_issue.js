const Transaction = require('./models/Transaction');
const mongoose = require('mongoose');

require('dotenv').config();

async function reproduce() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/temple_manager');
        console.log("Connected to DB");

        // 1. Cleanup
        await Transaction.deleteMany({ remarks: 'TEST_REPRO' });

        // 2. Create End-of-Year Transaction (The Bug Case)
        // Dec 31st 23:59 UTC
        // Previously this was excluded because endDate was Dec 31st 18:30 UTC (due to IST offset)
        await Transaction.create({
            date: new Date('2025-12-31T23:59:59Z'), 
            type: 'income',
            amount: 500,
            category: 'Donation',
            remarks: 'TEST_REPRO'
        });

        console.log("Created test transaction at 2025-12-31T23:59:59Z");

        // 3. Query Year 2025 Summary
        console.log("Fetching Summary for Year 2025...");
        const res = await fetch('http://localhost:5000/api/summary?year=2025');
        const data = await res.json();
        console.log("Summary 2025:", data);

        // We expect this 500 to be part of 'totalIncome'
        if (data.totalIncome >= 500) {
             console.log("PASS: Total Income includes the new transaction (Value:", data.totalIncome, ")");
        } else {
             console.error("FAIL: Total Income too low! (Value:", data.totalIncome, ") - Expected at least 500.");
        }
        
        console.log("Fetching Transactions for Year 2025...");
        const transRes = await fetch('http://localhost:5000/api/transactions?year=2025');
        const transData = await transRes.json();
        
        const found = transData.find(t => t.remarks === 'TEST_REPRO');
        if (found) {
            console.log("PASS: Found end-of-year transaction in 2025 list.");
        } else {
            console.error("FAIL: End-of-year transaction MISSING from 2025 list!");
        }

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.disconnect();
    }
}

reproduce();
