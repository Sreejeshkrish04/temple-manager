require('dotenv').config();
const mongoose = require('mongoose');
const Transaction = require('./models/Transaction');

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/temple_manager', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('MongoDB Connected for Migration'))
  .catch(err => console.log(err));

async function runMigration() {
    try {
        const result = await Transaction.updateMany(
            { transactionType: { $exists: false } }, // Or { $nin: ['bank', 'cash', 'nil'] }
            { $set: { transactionType: 'nil' } }
        );
        console.log(`Migration successful. Updated ${result.modifiedCount} records.`);
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

runMigration();
