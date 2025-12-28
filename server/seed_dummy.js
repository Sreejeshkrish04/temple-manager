const mongoose = require('mongoose');
const Transaction = require('./models/Transaction');

const MONGO_URI = 'mongodb://127.0.0.1:27017/temple_manager';

const seed = async () => {
    await mongoose.connect(MONGO_URI);
    const tx = new Transaction({
        date: new Date('2024-05-20'),
        type: 'income',
        amount: 5000,
        category: 'Festivals',
        remarks: 'Browser Verify'
    });
    await tx.save();
    console.log('Seeded 5000 income for 2024');
    await mongoose.disconnect();
};
seed();
