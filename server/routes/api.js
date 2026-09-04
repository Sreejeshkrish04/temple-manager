const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const Category = require('../models/Category');
const Settings = require('../models/Settings');

// Helper to separate date logic (Strict UTC)
const getYearRange = (year) => {
    const start = new Date(`${year}-01-01T00:00:00.000Z`);
    const end = new Date(`${parseInt(year) + 1}-01-01T00:00:00.000Z`);
    return { start, end };
};

const getMonthRange = (month) => {
    // month is "YYYY-MM"
    const start = new Date(`${month}-01T00:00:00.000Z`);
    // Safe next month calculation
    const y = start.getUTCFullYear();
    const m = start.getUTCMonth();
    const end = new Date(Date.UTC(m === 11 ? y + 1 : y, m === 11 ? 0 : m + 1, 1));
    return { start, end };
};

// GET all categories
router.get('/categories', async (req, res) => {
    try {
        const categories = await Category.find({}).sort({ name: 1 });
        res.json(categories);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Helper to ensure category exists
const ensureCategoryExists = async (name, type) => {
    if (!name) return;
    const normalizedName = name.trim();
    // Check case-insensitive
    const exists = await Category.findOne({ 
        name: { $regex: new RegExp(`^${normalizedName}$`, 'i') },
        type 
    });
    
    if (!exists) {
        await new Category({ name: normalizedName, type }).save();
    }
};

// GET all transactions
// GET all transactions (with optional month filter YYYY-MM)
router.get('/transactions', async (req, res) => {
    try {
        const { month, year, startDate, endDate } = req.query;
        let query = {};
        
        if (startDate && endDate) {
            query.date = { 
                $gte: new Date(startDate), 
                $lte: new Date(endDate) 
            };
        } else if (month) {
            const { start, end } = getMonthRange(month);
            query.date = { $gte: start, $lt: end };
        } else if (year) {
             const { start, end } = getYearRange(year);
             query.date = { $gte: start, $lt: end };
        }

        const transactions = await Transaction.find(query).sort({ date: -1 });
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST new transaction
router.post('/transactions', async (req, res) => {
    const { date, type, category, amount, remarks, transactionType } = req.body;
    
    try {
        // Ensure category exists in master list
        if (category) {
            await ensureCategoryExists(category, type);
        }

        const transaction = new Transaction({
            date,
            type,
            category,
            amount,
            remarks,
            transactionType
        });

        const newTransaction = await transaction.save();
        res.status(201).json(newTransaction);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// UPDATE transaction
router.put('/transactions/:id', async (req, res) => {
    try {
        const { date, type, category, amount, remarks, transactionType } = req.body;
        const transaction = await Transaction.findById(req.params.id);
        
        if (!transaction) return res.status(404).json({ message: 'Transaction not found' });

        // If category changed, ensure it exists
        if (category && (category !== transaction.category || type !== transaction.type)) {
            await ensureCategoryExists(category, type || transaction.type);
        }

        transaction.date = date || transaction.date;
        transaction.type = type || transaction.type;
        transaction.category = category || transaction.category;
        transaction.amount = amount || transaction.amount;
        transaction.remarks = remarks || transaction.remarks;
        transaction.transactionType = transactionType || transaction.transactionType;

        const updatedTransaction = await transaction.save();
        res.json(updatedTransaction);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE transaction
router.delete('/transactions/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);
        if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
        
        const { category, type } = transaction;

        await transaction.deleteOne();

        // Ghost Category Cleanup
        // Check if any other transactions use this category
        const usageCount = await Transaction.countDocuments({ category, type });
        
        if (usageCount === 0) {
            // Check if it's a system category
            const catDoc = await Category.findOne({ name: category, type });
            if (catDoc && !catDoc.isSystem) {
                await Category.deleteOne({ _id: catDoc._id });
                console.log(`Ghost category deleted: ${category} (${type})`);
            }
        }

        res.json({ message: 'Transaction deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET Summary (Monthly)
router.get('/summary', async (req, res) => {
    try {
        const { month, year, startDate: qStart, endDate: qEnd } = req.query;
        // console.log('GET /summary params:', req.query); 
        let startDate, endDate;

        if (qStart && qEnd) {
             startDate = new Date(qStart);
             // For closing balance logic, we often want the full day if user picks a date.
             // But if specific ISO strings are passed, we respect them.
             // If qEnd is '2025-03-31', standard Date parsing might handle it as start of day.
             // Usually filters are inclusive of the END date's full day if it's just a YYYY-MM-DD string.
             // However, let's assume valid ISO or handle the "end of day" logic if needed.
             // For strict correctness with standard date pickers sending 'YYYY-MM-DD':
             // const end = new Date(qEnd); end.setHours(23,59,59,999);
             // But let's assume the frontend sends what it needs or the simple comparison works for now if time components are 00:00.
             // To be safe for range inclusion:
             
             // If string is YYYY-MM-DD
             const isSimpleDate = /^\d{4}-\d{2}-\d{2}$/.test(qEnd);
             endDate = new Date(qEnd);
             if (isSimpleDate) {
                 endDate.setUTCHours(23, 59, 59, 999);
             }
        } else if (month) {
            const range = getMonthRange(month);
            startDate = range.start;
            endDate = range.end;
        } else if (year) {
             const range = getYearRange(year);
             startDate = range.start;
             endDate = range.end;
        } else {
            const now = new Date();
            const yearStr = now.getFullYear();
            const monthStr = String(now.getMonth() + 1).padStart(2, '0');
            const range = getMonthRange(`${yearStr}-${monthStr}`);
            startDate = range.start;
            endDate = range.end;
        }

        // 1. Calculate Opening Balance (All transactions before startDate)
        const previousTransactions = await Transaction.find({ date: { $lt: startDate } });
        let openingBalance = 0;
        previousTransactions.forEach(t => {
            if (t.type === 'income') openingBalance += t.amount;
            if (t.type === 'expense') openingBalance -= t.amount;
        });

        // 2. Calculate Current Metrics
        const currentTransactions = await Transaction.find({ 
            date: { $gte: startDate, $lt: endDate } 
        });

        let totalIncome = 0;
        let totalExpense = 0;
        let cashIncome = 0;
        let bankIncome = 0;
        let cashExpense = 0;
        let bankExpense = 0;

        currentTransactions.forEach(t => {
            if (t.type === 'income') {
                totalIncome += t.amount;
                if (t.transactionType === 'cash') {
                    cashIncome += t.amount;
                } else if (t.transactionType === 'bank') {
                    bankIncome += t.amount;
                }
            }
            if (t.type === 'expense') {
                totalExpense += t.amount;
                if (t.transactionType === 'cash') {
                    cashExpense += t.amount;
                } else if (t.transactionType === 'bank') {
                    bankExpense += t.amount;
                }
            }
        });

        const netIncome = totalIncome - totalExpense;
        const closingBalance = openingBalance + netIncome;

        // 3. Bank and Cash Balances Calculation (Dynamic)
        let settings = await Settings.findOne();
        if (!settings) {
            settings = await new Settings().save();
        }

        // Calculate Bank/Cash Opening Balance (Before startDate)
        const bankCashPrevious = await Transaction.find({ date: { $lt: startDate } });
        let bankOpeningBalance = settings.initialBankBalance;
        let cashOpeningBalance = settings.initialCashBalance;

        bankCashPrevious.forEach(t => {
            if (t.transactionType === 'bank') {
                if (t.type === 'income') bankOpeningBalance += t.amount;
                if (t.type === 'expense') bankOpeningBalance -= t.amount;
            } else if (t.transactionType === 'cash') {
                if (t.type === 'income') cashOpeningBalance += t.amount;
                if (t.type === 'expense') cashOpeningBalance -= t.amount;
            }
        });

        // Calculate Bank/Cash Period Activity (Between startDate and endDate)
        const bankCashCurrent = await Transaction.find({ date: { $gte: startDate, $lt: endDate } });
        let bankPeriodActivity = 0;
        let cashPeriodActivity = 0;

        bankCashCurrent.forEach(t => {
             if (t.transactionType === 'bank') {
                if (t.type === 'income') bankPeriodActivity += t.amount;
                if (t.type === 'expense') bankPeriodActivity -= t.amount;
            } else if (t.transactionType === 'cash') {
                if (t.type === 'income') cashPeriodActivity += t.amount;
                if (t.type === 'expense') cashPeriodActivity -= t.amount;
            }
        });

        // Calculate Closing Balances
        const bankClosingBalance = bankOpeningBalance + bankPeriodActivity;
        const cashClosingBalance = cashOpeningBalance + cashPeriodActivity;

        res.json({
            openingBalance,
            totalIncome,
            totalExpense,
            netIncome,
            closingBalance,
            bankOpeningBalance,
            cashOpeningBalance,
            bankPeriodActivity,
            cashPeriodActivity,
            bankClosingBalance,
            cashClosingBalance,
            cashIncome,
            bankIncome,
            cashExpense,
            bankExpense
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
// GET Settings
router.get('/settings', async (req, res) => {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = await new Settings().save();
        }
        res.json(settings);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// UPDATE Settings
router.put('/settings', async (req, res) => {
    try {
        const { initialBankBalance, initialCashBalance } = req.body;
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings();
        }
        if (initialBankBalance !== undefined) settings.initialBankBalance = initialBankBalance;
        if (initialCashBalance !== undefined) settings.initialCashBalance = initialCashBalance;
        
        const updated = await settings.save();
        res.json(updated);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Login Endpoint
router.post('/auth/login', (req, res) => {
    const { username, password } = req.body;
    // Simple hardcoded check for MVP
    if (username === 'admin' && password === 'temple123') {
        res.json({ message: 'Login successful', token: 'mock-token-123', role: 'admin' });
    } else {
        res.status(401).json({ message: 'Invalid credentials' });
    }
});

// SYSTEM CATEGORIES for Seeding
const SYSTEM_CATEGORIES = [
    // INCOME
    { name: 'Vazhipadu', type: 'income' },
    { name: 'Pooja', type: 'income' },
    { name: 'Kanikka', type: 'income' },
    { name: 'Annadanam', type: 'income' },
    { name: 'Donations', type: 'income' },
    { name: 'Oil', type: 'income' },
    { name: 'Advance', type: 'income' },
    { name: 'Paravadaka', type: 'income' },
    { name: 'Financial Assistance', type: 'income' },

    // EXPENSE
    { name: 'Pooja items', type: 'expense' },
    { name: 'Flowers', type: 'expense' },
    { name: 'Building Maintenance', type: 'expense' },
    { name: 'Rent', type: 'expense' },
    { name: 'Chendamelam', type: 'expense' },
    { name: 'Dakshina', type: 'expense' },
    { name: 'Panthal', type: 'expense' },
    { name: 'Light and Sound', type: 'expense' },
    { name: 'Manjal', type: 'expense' },
    { name: 'Pachakam', type: 'expense' },
    { name: 'Printing Charge', type: 'expense' },
    { name: 'Electricity', type: 'expense' },
    { name: 'Gas', type: 'expense' },
    { name: 'Provisions', type: 'expense' },
    { name: 'Textiles', type: 'expense' },
    { name: 'Kitchen Construction', type: 'expense' },
    { name: 'Chatty', type: 'expense' },
    { name: 'Vehicle Rent', type: 'expense' },
    { name: 'Miscellaneous', type: 'expense' },
    { name: 'Salary', type: 'expense' },
    { name: 'Water', type: 'expense' },
    { name: 'Fuel', type: 'expense' }
];

router.post('/seed-categories', async (req, res) => {
    try {
        let upserted = 0;
        let modified = 0;

        for (const cat of SYSTEM_CATEGORIES) {
            const existing = await Category.findOne({ name: cat.name, type: cat.type });
            if (existing) {
                if (!existing.isSystem) {
                    existing.isSystem = true;
                    await existing.save();
                    modified++;
                }
            } else {
                await new Category({ name: cat.name, type: cat.type, isSystem: true }).save();
                upserted++;
            }
        }
        res.json({ message: 'Seeding complete', modified, upserted });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
