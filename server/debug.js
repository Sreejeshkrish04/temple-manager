const mongoose = require('mongoose');

console.log("Starting debug script...");

const MONGO_URI = 'mongodb://localhost:27017/temple_manager';

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('Connected to MongoDB successfully');
        mongoose.disconnect();
    })
    .catch(err => {
        console.error('Connection failed:', err);
    });
