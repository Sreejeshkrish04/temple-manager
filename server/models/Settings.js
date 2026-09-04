const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
    initialBankBalance: {
        type: Number,
        default: 23342
    },
    initialCashBalance: {
        type: Number,
        default: 5053
    }
});

module.exports = mongoose.model('Settings', SettingsSchema);
