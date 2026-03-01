const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
    date: {
        type: Date,
        default: Date.now,
        required: true
    },
    type: {
        type: String,
        enum: ['income', 'expense'],
        required: true
    },
    category: {
        type: String,
        required: true,
        // For income: Vazhipadu, Pooja, Kanikka, Annadanam, Donations, Oil, Advance
    },
    amount: {
        type: Number,
        required: true
    },
    remarks: {
        type: String
    },
    transactionType: {
        type: String,
        enum: ['bank', 'cash', 'nil'],
        default: 'nil'
    }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', TransactionSchema);
