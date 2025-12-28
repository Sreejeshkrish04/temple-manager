const Transaction = require('./models/Transaction');
const mongoose = require('mongoose');
require('dotenv').config();

async function verify() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/temple_manager');
        const TEST_TAG = 'VERIFY_YEAR_STATS';
        
        await Transaction.deleteMany({ remarks: TEST_TAG });

        // Create 2024 Income
        const t1 = await Transaction.create({
            date: new Date('2024-06-15T10:00:00Z'),
            type: 'income',
            amount: 500,
            category: 'Event',
            remarks: TEST_TAG
        });
        console.log("Created T1:", t1._id);

        try {
            // Check list first
            const lstRes = await fetch('http://localhost:5000/api/transactions?year=2024');
            const lst = await lstRes.json();
            const found = lst.find(x => x._id.toString() === t1._id.toString());
            console.log("Found in API List:", !!found);
            
            // Check Summary
            const res = await fetch('http://localhost:5000/api/summary?year=2024');
            const data = await res.json();
            
            console.log("SUMMARY_START");
            console.log(JSON.stringify(data));
            console.log("SUMMARY_END");

        } catch (e) {
            console.log("API_ERROR:", e.message);
        }

    } catch (err) {
        console.log("DB_ERROR:", err);
    } finally {
        await mongoose.disconnect();
    }
}

verify();
