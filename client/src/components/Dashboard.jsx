import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp, TrendingDown, Clock, Search, Filter, Calendar, ChevronLeft, ChevronRight, Edit, Trash2 } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';
import { ALL_CATEGORIES } from '../utils/categories';
import { API_URL } from '../config';

const Dashboard = () => {
    const navigate = useNavigate();
    const [transactions, setTransactions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [summary, setSummary] = useState({
        openingBalance: 0,
        totalIncome: 0,
        totalExpense: 0,
        netIncome: 0,
        closingBalance: 0,
        bankOpeningBalance: 0,
        cashOpeningBalance: 0,
        bankPeriodActivity: 0,
        cashPeriodActivity: 0,
        bankClosingBalance: 0,
        cashClosingBalance: 0,
        cashIncome: 0,
        bankIncome: 0,
        cashExpense: 0,
        bankExpense: 0
    });

    const [viewMode, setViewMode] = useState('month');
    const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7));
    const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());

    // Categories List for Filter
    const [categories, setCategories] = useState(['All']);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        axios.get(`${API_URL}/categories`)
            .then(res => {
                const fetched = res.data.map(c => c.name).sort();
                setCategories(['All', ...fetched]);
            })
            .catch(err => console.error("Error fetching categories:", err));
    }, []);

    const fetchData = () => {
        setIsLoading(true);
        const params = {};
        if (viewMode === 'month') {
            params.month = filterMonth;
        } else {
            params.year = filterYear;
        }

        Promise.all([
            axios.get(`${API_URL}/summary`, { params }),
            axios.get(`${API_URL}/transactions`, { params })
        ])
            .then(([summaryRes, transactionsRes]) => {
                setSummary(summaryRes.data);
                setTransactions(transactionsRes.data); 
            })
            .catch(err => console.error(err))
            .finally(() => setIsLoading(false));
    };

    useEffect(() => {
        fetchData();
    }, [filterMonth, filterYear, viewMode]);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount);
    };

    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            const matchesSearch = 
                (t.remarks && t.remarks.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()));
            
            const matchesCategory = selectedCategory === 'All' || 
                (t.category && t.category.toLowerCase().trim() === selectedCategory.toLowerCase().trim());

            return matchesSearch && matchesCategory;
        });
    }, [transactions, searchTerm, selectedCategory]);

    const handlePrevMonth = () => {
        const [year, month] = filterMonth.split('-').map(Number);
        let newYear = year;
        let newMonth = month - 1;
        if (newMonth === 0) {
            newMonth = 12;
            newYear -= 1;
        }
        setFilterMonth(`${newYear}-${String(newMonth).padStart(2, '0')}`);
    };

    const handleNextMonth = () => {
        const [year, month] = filterMonth.split('-').map(Number);
        let newYear = year;
        let newMonth = month + 1;
        if (newMonth === 13) {
            newMonth = 1;
            newYear += 1;
        }
        setFilterMonth(`${newYear}-${String(newMonth).padStart(2, '0')}`);
    };

    const handlePrevYear = () => {
        setFilterYear(prevYear => (parseInt(prevYear) - 1).toString());
    };

    const handleNextYear = () => {
        setFilterYear(prevYear => (parseInt(prevYear) + 1).toString());
    };

    const [deleteId, setDeleteId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const handleDeleteClick = (id) => {
        setDeleteId(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        
        try {
            await axios.delete(`http://127.0.0.1:5000/api/transactions/${deleteId}`);
            setTransactions(prev => prev.filter(t => t._id !== deleteId));
            fetchData();
            setIsDeleteModalOpen(false);
            setDeleteId(null);
        } catch (err) {
            console.error("Error deleting transaction", err);
            alert("Failed to delete transaction");
        }
    };

    const handleEdit = (transaction) => {
        navigate(transaction.type === 'income' ? '/income' : '/expense', {
            state: { transaction }
        });
    };

    return (
        <div className="space-y-8 animate-fade-in font-['Inter']">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Welcome back, Admin</h1>
                    <p className="text-slate-400 mt-1">Financial overview for {viewMode === 'month' ? new Date(filterMonth).toLocaleString('default', { month: 'long', year: 'numeric' }) : filterYear}</p>
                </div>
                
                <div className="glass-card p-1.5 rounded-2xl flex items-center gap-4">
                     <div className="flex bg-white/10 rounded-xl p-1">
                        <button 
                            onClick={() => setViewMode('month')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${viewMode === 'month' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Month
                        </button>
                        <button 
                            onClick={() => setViewMode('year')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${viewMode === 'year' ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Year
                        </button>
                    </div>

                    {viewMode === 'month' ? (
                       <div className="flex items-center gap-2 bg-white/5 rounded-xl px-2 py-1">
                           <button onClick={handlePrevMonth} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                                <ChevronLeft className="w-5 h-5" />
                           </button>
                           <div className="relative group">
                               <input 
                                   type="month" 
                                   value={filterMonth}
                                   onChange={(e) => setFilterMonth(e.target.value)}
                                   className="bg-transparent border-none text-white text-sm font-bold focus:ring-0 cursor-pointer w-[140px] text-center"
                                   style={{ colorScheme: 'dark' }}
                               />
                           </div>
                           <button onClick={handleNextMonth} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                               <ChevronRight className="w-5 h-5" />
                           </button>
                       </div>
                    ) : (
                        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-2 py-1">
                           <button onClick={handlePrevYear} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                                <ChevronLeft className="w-5 h-5" />
                           </button>
                           <span className="text-white text-sm font-bold w-[80px] text-center">{filterYear}</span>
                           <button onClick={handleNextYear} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors">
                               <ChevronRight className="w-5 h-5" />
                           </button>
                       </div>
                    )}
                </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                {/* Total Balance */}
                <div className="bg-gradient-to-br from-purple-600 to-blue-700 shadow-[0_0_20px_rgba(147,51,234,0.5)] rounded-3xl p-6 text-white relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300 lg:col-span-2">
                    <div className="absolute top-0 right-0 p-6 opacity-20">
                        <Wallet className="w-24 h-24 transform translate-x-4 -translate-y-4" />
                    </div>
                    <p className="text-purple-200 font-medium mb-1 flex items-center gap-2">
                         Total Balance
                    </p>
                    <h3 className="text-4xl font-bold mb-4 tracking-tight">{formatCurrency(summary.closingBalance)}</h3>
                    <div className="flex items-center gap-2 text-sm text-purple-100 bg-white/20 w-fit px-3 py-1 rounded-full backdrop-blur-md">
                        <span>Op: {formatCurrency(summary.openingBalance)}</span>
                    </div>
                </div>

                {/* Bank Balance Dashboard Widget */}
                <div className="glass-card rounded-3xl p-6 relative overflow-hidden transition-all duration-300 flex flex-col justify-between group hover:scale-[1.02] border-t border-white/5">
                    {/* Background Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none"></div>
                    
                    {isLoading ? (
                         <div className="absolute inset-0 bg-[#0f111a]/50 backdrop-blur-sm z-10 flex items-center justify-center">
                              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                         </div>
                    ) : null}

                    {/* Header */}
                    <div className="flex justify-between items-start mb-4 relative z-0">
                        <div>
                            <p className="text-slate-400 font-medium text-sm flex items-center gap-1.5">
                                <Wallet size={16} className="text-blue-400" />
                                Bank Tracking
                            </p>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="relative z-0">
                        {/* Selected Period Closing Balance Main Callout */}
                        <div className="mb-4">
                             <h3 className="text-3xl font-bold text-white tracking-tight">{formatCurrency(summary.bankClosingBalance)}</h3>
                             <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Closing Balance</p>
                        </div>
                        
                        {/* Breakdown Metrics */}
                        <div className="grid grid-cols-2 gap-3 p-3 bg-black/20 rounded-2xl border border-white/5">
                            <div>
                                <p className="text-[11px] text-slate-400 font-medium mb-0.5">Opening (Op)</p>
                                <p className="text-sm font-semibold text-white truncate" title={formatCurrency(summary.bankOpeningBalance)}>{formatCurrency(summary.bankOpeningBalance)}</p>
                            </div>
                            <div>
                                <p className="text-[11px] text-slate-400 font-medium mb-0.5">Period Net</p>
                                <p className={`text-sm font-semibold flex items-center gap-1 ${summary.bankPeriodActivity >= 0 ? 'text-blue-400' : 'text-red-400'}`}>
                                    {summary.bankPeriodActivity >= 0 ? '+' : ''}{formatCurrency(summary.bankPeriodActivity)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Cash Balance Dashboard Widget */}
                <div className="glass-card rounded-3xl p-6 relative overflow-hidden transition-all duration-300 flex flex-col justify-between group hover:scale-[1.02] border-t border-white/5">
                    {/* Background Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent pointer-events-none"></div>

                    {isLoading ? (
                         <div className="absolute inset-0 bg-[#0f111a]/50 backdrop-blur-sm z-10 flex items-center justify-center">
                              <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                         </div>
                    ) : null}

                    {/* Header */}
                    <div className="flex justify-between items-start mb-4 relative z-0">
                        <div>
                            <p className="text-slate-400 font-medium text-sm flex items-center gap-1.5">
                                <Wallet size={16} className="text-emerald-400" />
                                Cash Tracking
                            </p>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="relative z-0">
                        <div className="mb-4">
                             <h3 className="text-3xl font-bold text-white tracking-tight">{formatCurrency(summary.cashClosingBalance)}</h3>
                             <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">Closing Balance</p>
                        </div>
                        
                        {/* Breakdown Metrics */}
                        <div className="grid grid-cols-2 gap-3 p-3 bg-black/20 rounded-2xl border border-white/5">
                            <div>
                                <p className="text-[11px] text-slate-400 font-medium mb-0.5">Opening (Op)</p>
                                <p className="text-sm font-semibold text-white truncate" title={formatCurrency(summary.cashOpeningBalance)}>{formatCurrency(summary.cashOpeningBalance)}</p>
                            </div>
                            <div>
                                <p className="text-[11px] text-slate-400 font-medium mb-0.5">Period Net</p>
                                <p className={`text-sm font-semibold ${summary.cashPeriodActivity >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {summary.cashPeriodActivity >= 0 ? '+' : ''}{formatCurrency(summary.cashPeriodActivity)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Income & Expense Mini Cards */}
                <div className="flex flex-col gap-4">
                    {/* Monthly Income */}
                    <div className="glass-card rounded-2xl p-4 relative overflow-hidden flex-1 flex flex-col justify-center">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-slate-400 text-xs font-medium mb-1">Income</p>
                                <h3 className="text-lg font-bold text-white mb-1">{formatCurrency(summary.totalIncome)}</h3>
                                <p className="text-[10px] text-slate-400 mt-1 font-semibold tracking-wide border-t border-white/5 pt-1">
                                    Bank: {formatCurrency(summary.bankIncome || 0)} | Cash: {formatCurrency(summary.cashIncome || 0)}
                                </p>
                            </div>
                            <div className="p-2 bg-cyan-400/10 rounded-lg text-cyan-400">
                                <TrendingUp size={16} />
                            </div>
                        </div>
                    </div>

                    {/* Monthly Expense */}
                    <div className="glass-card rounded-2xl p-4 relative overflow-hidden flex-1 flex flex-col justify-center">
                         <div className="flex justify-between items-start">
                            <div>
                                <p className="text-slate-400 text-xs font-medium mb-1">Expense</p>
                                <h3 className="text-lg font-bold text-white mb-1">{formatCurrency(summary.totalExpense)}</h3>
                                <p className="text-[10px] text-slate-400 mt-1 font-semibold tracking-wide border-t border-white/5 pt-1">
                                    Bank: {formatCurrency(summary.bankExpense || 0)} | Cash: {formatCurrency(summary.cashExpense || 0)}
                                </p>
                            </div>
                            <div className="p-2 bg-pink-500/10 rounded-lg text-pink-500">
                                <TrendingDown size={16} />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Activity Section */}
            <div className="flex flex-col gap-6">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <h3 className="text-xl font-bold text-white">Recent Activity</h3>
                    
                    {/* Filters */}
                    <div className="glass-card p-2 rounded-2xl flex gap-3 items-center w-full md:w-auto overflow-x-auto">
                        <div className="relative flex-1 md:flex-none">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input 
                                type="text"
                                placeholder="Search..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="bg-transparent border-none text-white placeholder-slate-500 focus:ring-0 text-sm pl-9 w-32 md:w-48"
                            />
                        </div>
                        <div className="h-6 w-px bg-white/10"></div>
                        <select 
                            value={selectedCategory} 
                            onChange={e => setSelectedCategory(e.target.value)}
                            className="bg-transparent text-slate-300 text-sm focus:outline-none cursor-pointer"
                        >
                            {categories.map(c => <option key={c} value={c} className="bg-[#121421] text-white">{c}</option>)}
                        </select>
                    </div>
                </div>

                <div className="space-y-1">
                    {isLoading ? (
                        <div className="flex justify-center p-12">
                             <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-400"></div>
                        </div>
                    ) : filteredTransactions.length === 0 ? (
                        <div className="glass-card rounded-2xl p-12 text-center">
                            <p className="text-slate-400">No transactions found</p>
                        </div>
                    ) : (
                        filteredTransactions.map((t) => (
                            <div key={t._id} className="glass-card mb-3 p-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between hover:bg-white/10 transition-colors group gap-4">
                                <div className="flex items-center gap-4 w-full md:w-auto">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                                        t.type === 'income' 
                                            ? 'bg-cyan-400/10 text-cyan-400' 
                                            : 'bg-pink-500/10 text-pink-500'
                                    }`}>
                                        {t.type === 'income' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="font-bold text-white text-base truncate">{t.category}</h4>
                                        <p className="text-sm text-slate-400 truncate max-w-[200px] md:max-w-xs">{t.remarks || 'No remarks'} • {new Date(t.date).toLocaleDateString()}</p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between w-full md:w-auto gap-6 pl-16 md:pl-0">
                                    <div className="text-right">
                                        <p className={`font-bold text-lg ${
                                            t.type === 'income' ? 'text-cyan-400' : 'text-pink-500'
                                        }`}>
                                            {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={() => handleEdit(t)}
                                            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                                            title="Edit"
                                        >
                                            <Edit size={16} />
                                        </button>
                                         <button 
                                            onClick={() => handleDeleteClick(t._id)}
                                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                            title="Delete"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <ConfirmationModal 
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="Delete Transaction"
                message="Are you sure you want to delete this transaction? This action cannot be undone."
            />
        </div>
    );
};

export default Dashboard;
