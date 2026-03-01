const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
    initialBankBalance: {
        type: Number,
        default: 15469
    },
    initialCashBalance: {
        type: Number,
        default: 2593
    }
});

module.exports = mongoose.model('Settings', SettingsSchema);
