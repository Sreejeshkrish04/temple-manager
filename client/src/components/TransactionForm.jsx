import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Save, X, Calendar, Tag, IndianRupee, FileText, ChevronRight, Wallet } from 'lucide-react';

import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../utils/categories';
import { API_URL } from '../config';

const TransactionForm = ({ type }) => {
    const navigate = useNavigate();
    const { state } = useLocation();
    const isEditMode = !!state?.transaction;
    
    // Form and UI fetchState
    const [formData, setFormData] = useState({
        date: state?.transaction?.date ? state.transaction.date.split('T')[0] : new Date().toISOString().split('T')[0],
        category: state?.transaction?.category || '',
        amount: state?.transaction?.amount || '',
        remarks: state?.transaction?.remarks || '',
        transactionType: state?.transaction?.transactionType || 'nil'
    });

    const [availableCategories, setAvailableCategories] = useState([]);
    const [isCustomCategory, setIsCustomCategory] = useState(false);
    const [customCategoryInput, setCustomCategoryInput] = useState('');

    const transactionId = state?.transaction?._id;

    // Fetch categories on mount
    useEffect(() => {
        axios.get(`${API_URL}/categories`)
            .then(res => {
                // Filter by type (income/expense)
                const relevant = res.data
                    .filter(c => c.type === type)
                    .map(c => c.name);
                setAvailableCategories(relevant);
            })
            .catch(err => console.error("Error fetching categories:", err));
    }, [type]);

    const handleCategoryChange = (e) => {
        const value = e.target.value;
        if (value === '__NEW__') {
            setIsCustomCategory(true);
            setFormData({ ...formData, category: '' });
        } else {
            setIsCustomCategory(false);
            setFormData({ ...formData, category: value });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Use custom input if selected
        const finalCategory = isCustomCategory ? customCategoryInput : formData.category;
        
        if (!finalCategory) {
            alert("Please select or enter a category");
            return;
        }

        const payload = {
            ...formData,
            category: finalCategory,
            type
        };

        try {
            if (isEditMode) {
                await axios.put(`${API_URL}/transactions/${transactionId}`, payload);
            } else {
                await axios.post(`${API_URL}/transactions`, payload);
            }
            navigate('/reports');
        } catch (err) {
            console.error(err);
            alert('Failed to save transaction');
        }
    };

    return (
        <div className="min-h-[calc(100vh-100px)] flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-glass-surface backdrop-blur-xl rounded-3xl shadow-3d overflow-hidden animate-fade-in relative z-10 border border-glass-border">
                {/* Header */}
                <div className={`px-8 py-6 border-b border-white/10 flex justify-between items-center bg-white/5`}>
                    <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            {type === 'income' ? <div className="w-2 h-2 rounded-full bg-neon-green shadow-glow-green"></div> : <div className="w-2 h-2 rounded-full bg-neon-pink shadow-glow-pink"></div>}
                            {isEditMode ? 'Edit' : 'New'} {type === 'income' ? 'Income' : 'Expense'}
                        </h2>
                        <p className="text-sm text-slate-400 mt-1">
                            {isEditMode ? 'Update transaction details' : 'Record a new transaction'}
                        </p>
                    </div>
                    <button 
                        onClick={() => navigate('/')}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    {/* Amount Input */}
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <IndianRupee className={`h-5 w-5 transition-colors ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`} />
                        </div>
                        <input
                            type="number"
                            required
                            step="0.01"
                            min="0"
                            className={`block w-full pl-12 pr-4 py-4 bg-black/20 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:border-transparent transition-all font-bold text-lg
                            ${type === 'income' ? 'focus:ring-neon-green focus:shadow-glow-green' : 'focus:ring-neon-pink focus:shadow-glow-pink'}`}
                            placeholder="0.00"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        />
                        <label className={`absolute -top-2 left-3 px-1.5 bg-[#1a1d2d] text-xs font-semibold transition-colors rounded
                            ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`}>
                            Amount
                        </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Date Input */}
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Calendar className={`h-5 w-5 transition-colors ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`} />
                            </div>
                            <input
                                type="date"
                                required
                                className={`block w-full pl-10 pr-4 py-3.5 bg-black/20 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:border-transparent transition-all text-sm font-medium appearance-none color-scheme-dark
                                ${type === 'income' ? 'focus:ring-neon-green' : 'focus:ring-neon-pink'}`}
                                value={formData.date}
                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            />
                            <label className={`absolute -top-2 left-3 px-1.5 bg-[#1a1d2d] text-xs font-semibold transition-colors rounded
                                ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`}>
                                Date
                            </label>
                        </div>

                        {/* Payment Mode */}
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Wallet className={`h-5 w-5 transition-colors ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`} />
                            </div>
                            <select
                                className={`block w-full pl-10 pr-8 py-3.5 bg-black/20 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:border-transparent transition-all text-sm font-medium appearance-none cursor-pointer
                                ${type === 'income' ? 'focus:ring-neon-green' : 'focus:ring-neon-pink'}`}
                                value={formData.transactionType}
                                onChange={(e) => setFormData({ ...formData, transactionType: e.target.value })}
                            >
                                <option value="nil" className="bg-midnight text-white">Nil</option>
                                <option value="bank" className="bg-midnight text-white">Bank</option>
                                <option value="cash" className="bg-midnight text-white">Cash</option>
                            </select>
                            <label className={`absolute -top-2 left-3 px-1.5 bg-[#1a1d2d] text-xs font-semibold transition-colors rounded
                                ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`}>
                                Payment Mode
                            </label>
                            
                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                <ChevronRight className="h-4 w-4 text-slate-400 rotate-90" />
                            </div>
                        </div>

                         {/* Category Select Logic */}
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Tag className={`h-5 w-5 transition-colors ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`} />
                            </div>
                            
                            {!isCustomCategory ? (
                                <>
                                    <select
                                        required
                                        className={`block w-full pl-10 pr-8 py-3.5 bg-black/20 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:border-transparent transition-all text-sm font-medium appearance-none cursor-pointer
                                        ${type === 'income' ? 'focus:ring-neon-green' : 'focus:ring-neon-pink'}`}
                                        value={formData.category}
                                        onChange={handleCategoryChange}
                                    >
                                        <option value="" className="bg-midnight text-slate-400">Select</option>
                                        {availableCategories.map(cat => (
                                            <option key={cat} value={cat} className="bg-midnight text-white">{cat}</option>
                                        ))}
                                        <option value="__NEW__" className="bg-midnight text-neon-blue font-bold">+ Add New Category</option>
                                    </select>
                                    
                                     {/* Custom Arrow */}
                                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                        <ChevronRight className="h-4 w-4 text-slate-400 rotate-90" />
                                    </div>
                                </>
                            ) : (
                                <div className="flex items-center">
                                    <input 
                                        type="text"
                                        autoFocus
                                        placeholder="Enter category name"
                                        className={`block w-full pl-10 pr-8 py-3.5 bg-black/20 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-1 focus:border-transparent transition-all text-sm font-medium
                                        ${type === 'income' ? 'focus:ring-neon-green' : 'focus:ring-neon-pink'}`}
                                        value={customCategoryInput}
                                        onChange={(e) => setCustomCategoryInput(e.target.value)}
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setIsCustomCategory(false)}
                                        className="absolute right-2 p-1 bg-white/10 hover:bg-white/20 rounded-full text-slate-400 hover:text-white"
                                        title="Cancel custom category"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            )}

                            <label className={`absolute -top-2 left-3 px-1.5 bg-[#1a1d2d] text-xs font-semibold transition-colors rounded
                                ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`}>
                                Category
                            </label>
                        </div>
                    </div>

                    {/* Remarks Input */}
                    <div className="relative group">
                        <div className="absolute top-3 left-3 flex items-start pointer-events-none">
                            <FileText className={`h-5 w-5 transition-colors ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`} />
                        </div>
                        <textarea
                            className={`block w-full pl-10 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:border-transparent transition-all text-sm resize-none h-24
                            ${type === 'income' ? 'focus:ring-neon-green' : 'focus:ring-neon-pink'}`}
                            placeholder="Add remarks (optional)"
                            value={formData.remarks}
                            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                        />
                         <label className={`absolute -top-2 left-3 px-1.5 bg-[#1a1d2d] text-xs font-semibold transition-colors rounded
                            ${type === 'income' ? 'text-slate-400 group-focus-within:text-neon-green' : 'text-slate-400 group-focus-within:text-neon-pink'}`}>
                            Remarks
                        </label>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className={`w-full py-3.5 px-4 rounded-xl text-midnight font-bold text-sm tracking-wide shadow-lg transform transition hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2
                        ${type === 'income' 
                            ? 'bg-neon-green hover:bg-emerald-400 shadow-glow-green' 
                            : 'bg-neon-pink hover:bg-rose-400 shadow-glow-pink'}`}
                    >
                        <Save className="w-5 h-5" />
                        <span>{isEditMode ? 'Update' : 'Save'} Transaction</span>
                    </button>
                </form>
            </div>
        </div>
    );
};


export default TransactionForm;
