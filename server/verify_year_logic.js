const mongoose = require('mongoose');
const Transaction = require('./models/Transaction');

// URL for the running server
const API_URL = 'http://127.0.0.1:5000/api';
const MONGO_URI = 'mongodb://127.0.0.1:27017/temple_manager';

const seedData = async () => {
    console.log('Attempting to connect to Mongo...');
    await mongoose.connect(MONGO_URI);
    console.log('Connected to DB for seeding...');

    await Transaction.deleteMany({});
    console.log('Cleared Transactions');

    const transactions = [
        // Year 2023 (Previous)
        { date: new Date('2023-12-01'), type: 'income', amount: 1000, category: 'Donation', remarks: 'Prev Year Income' },
        { date: new Date('2023-12-15'), type: 'expense', amount: 200, category: 'Maintenance', remarks: 'Prev Year Expense' },
        
        // Year 2024 (Target)
        { date: new Date('2024-01-05'), type: 'income', amount: 500, category: 'Donation', remarks: 'Curr Year Income' },
        { date: new Date('2024-02-10'), type: 'expense', amount: 100, category: 'Maintenance', remarks: 'Curr Year Expense' },
        
        // Year 2025 (Future)
        { date: new Date('2025-01-01'), type: 'income', amount: 2000, category: 'Future', remarks: 'Future Income' }
    ];

    await Transaction.insertMany(transactions);
    console.log('Seeded Data');
};

const verify = async () => {
    try {
        await seedData();
        
        // Allow some time for DB to sync if needed, though await above should be enough.
        
        const response = await fetch(`${API_URL}/summary?year=2024`);
        const data = await response.json();
        
        console.log('API Response for 2024:', data);

        const expected = {
            openingBalance: 800,  // 1000 - 200
            totalIncome: 500,
            totalExpense: 100,
            closingBalance: 1200  // 800 + 500 - 100
        };

        let passed = true;
        if (data.openingBalance !== expected.openingBalance) {
            console.error(`FAIL: Opening Balance. Expected ${expected.openingBalance}, got ${data.openingBalance}`);
            passed = false;
        }
        if (data.totalIncome !== expected.totalIncome) {
            console.error(`FAIL: Total Income. Expected ${expected.totalIncome}, got ${data.totalIncome}`);
            passed = false;
        }
        if (data.totalExpense !== expected.totalExpense) {
            console.error(`FAIL: Total Expense. Expected ${expected.totalExpense}, got ${data.totalExpense}`);
            passed = false;
        }
        if (data.closingBalance !== expected.closingBalance) {
            console.error(`FAIL: Closing Balance. Expected ${expected.closingBalance}, got ${data.closingBalance}`);
            passed = false;
        }

        if (passed) {
            console.log('✅ SUCCESS: All Year Logic checks passed!');
        } else {
            console.log('❌ FAILURE: Checks failed.');
            process.exit(1);
        }

    } catch (err) {
        console.error('Error running verification:', err);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
};

verify();
