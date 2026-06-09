import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FileText, Download, Filter, Edit, Calendar, Printer, FileSpreadsheet, TrendingUp, TrendingDown, DollarSign, Activity, Search, X, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { saveAs } from 'file-saver';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

import { ALL_CATEGORIES } from '../utils/categories';
import { API_URL } from '../config';

const ReportView = () => {
    const navigate = useNavigate();
    const [transactions, setTransactions] = useState([]);
    
    // Reporting State
    const [reportType, setReportType] = useState('month'); // 'month', 'year', 'custom'
    const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7));
    const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());
    const [customRange, setCustomRange] = useState({
        start: new Date().toISOString().slice(0, 10),
        end: new Date().toISOString().slice(0, 10)
    });

    const [reportSummary, setReportSummary] = useState(null);

    // Search and Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    
    // Categories List
    const [categories, setCategories] = useState(['All']);

    useEffect(() => {
        axios.get(`${API_URL}/categories`)
            .then(res => {
                const fetched = res.data.map(c => c.name).sort();
                setCategories(['All', ...fetched]);
            })
            .catch(err => console.error("Error fetching categories:", err));
    }, []);

    // Colors for Charts
    const COLORS = ['#D97706', '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#6366F1'];

    // Fetch Data Effect
    useEffect(() => {
        let params = {};

        if (reportType === 'month') {
            params.month = filterMonth;
        } else if (reportType === 'year') {
            params.year = filterYear;
        } else if (reportType === 'custom') {
            // Validation: Max 365 days
            const start = new Date(customRange.start);
            const end = new Date(customRange.end);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays > 365) {
                // Determine which date changed last to decide which one to reset? 
                // Ideally we just don't fetch or show error. For now, let's just not fetch if invalid range?
                // Or better, we let the UI handle the error message and just return here.
                return; 
            }
            
            if (customRange.start && customRange.end) {
                 params.startDate = customRange.start;
                 params.endDate = customRange.end;
            } else {
                return; // Don't fetch if dates are missing
            }
        }

        // Fetch Transactions
        axios.get(`${API_URL}/transactions`, { params })
            .then(res => setTransactions(res.data))
            .catch(err => console.error(err));

        // Fetch Summary
        axios.get(`${API_URL}/summary`, { params })
            .then(res => setReportSummary(res.data))
            .catch(err => console.error(err));
    }, [filterMonth, filterYear, reportType, customRange]);

    // Filtered Transactions Logic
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

    // Breakdown Type State
    const [breakdownType, setBreakdownType] = useState('expense');

    // Derived Data for Insights (using filtered data)
    const { totalIncome, totalExpense, netProfit, expenseBreakdown, incomeBreakdown, highestExpenseCategory } = useMemo(() => {
        let income = 0;
        let expense = 0;
        const expenseCats = {};
        const incomeCats = {};

        filteredTransactions.forEach(t => {
            if (t.type === 'income') {
                income += t.amount;
                incomeCats[t.category] = (incomeCats[t.category] || 0) + t.amount;
            } else {
                expense += t.amount;
                expenseCats[t.category] = (expenseCats[t.category] || 0) + t.amount;
            }
        });

        const mapBreakdown = (cats) => Object.entries(cats).map(([name, value]) => ({ name, value }));
        
        let maxCategory = { name: 'None', value: 0 };
        const eBreakdown = mapBreakdown(expenseCats);
        eBreakdown.forEach(c => {
            if (c.value > maxCategory.value) maxCategory = c;
        });

        return {
            totalIncome: income,
            totalExpense: expense,
            netProfit: income - expense,
            expenseBreakdown: eBreakdown,
            incomeBreakdown: mapBreakdown(incomeCats),
            highestExpenseCategory: maxCategory.name
        };
    }, [filteredTransactions]);

    const currentBreakdownData = breakdownType === 'expense' ? expenseBreakdown : incomeBreakdown;

    const cashFlowData = [
        { name: 'Income', amount: totalIncome },
        { name: 'Expense', amount: totalExpense }
    ];

    const handleEdit = (transaction) => {
        navigate(transaction.type === 'income' ? '/income' : '/expense', {
            state: { transaction }
        });
    };

    const handleExportSummaryPDF = () => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;

        // --- 1. Header Section ---
        doc.setFontSize(22);
        doc.setFont(undefined, 'bold');
        doc.text("Financial Summary Report", 14, 20);

        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.setFont(undefined, 'normal');
        
        let dateStr = "";
        if (reportType === 'month') {
            dateStr = new Date(filterMonth).toLocaleDateString('default', { month: 'long', year: 'numeric' });
        } else if (reportType === 'year') {
            dateStr = `Year ${filterYear}`;
        } else if (reportType === 'custom') {
            const s = new Date(customRange.start).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' });
            const e = new Date(customRange.end).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' });
            dateStr = `${s} to ${e}`;
        }
        doc.text(`Period: ${dateStr}`, 14, 28);

        doc.setDrawColor(200);
        doc.line(14, 32, pageWidth - 14, 32);

        // --- 2. Financial Overview (Balances) ---
        let currentY = 42;
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.setFont(undefined, 'bold');
        doc.text("Financial Overview", 14, currentY);
        
        currentY += 8;
        doc.setFontSize(11);
        doc.setFont(undefined, 'normal');
        
        const openingBal = reportSummary?.openingBalance || 0;
        const bankOpeningBal = reportSummary?.bankOpeningBalance || 0;
        const cashOpeningBal = reportSummary?.cashOpeningBalance || 0;

        doc.text("Total Opening Balance:", 14, currentY);
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(openingBal), 65, currentY);
        doc.setFont(undefined, 'normal');

        currentY += 7;
        doc.text("Opening Bank Balance:", 14, currentY);
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(bankOpeningBal), 65, currentY);
        doc.setFont(undefined, 'normal');

        currentY += 7;
        doc.text("Opening Cash Balance:", 14, currentY);
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(cashOpeningBal), 65, currentY);
        doc.setFont(undefined, 'normal');

        currentY += 15;

        // --- 3. Data Aggregation ---
        const incomeMap = {};
        const expenseMap = {};
        let totalIncome = 0;
        let totalExpense = 0;
        let bankIncome = 0;
        let cashIncome = 0;
        let bankExpense = 0;
        let cashExpense = 0;

        filteredTransactions.forEach(t => {
            if (t.type === 'income') {
                incomeMap[t.category] = (incomeMap[t.category] || 0) + t.amount;
                totalIncome += t.amount;
                if (t.transactionType === 'bank') {
                    bankIncome += t.amount;
                } else if (t.transactionType === 'cash') {
                    cashIncome += t.amount;
                }
            } else {
                expenseMap[t.category] = (expenseMap[t.category] || 0) + t.amount;
                totalExpense += t.amount;
                if (t.transactionType === 'bank') {
                    bankExpense += t.amount;
                } else if (t.transactionType === 'cash') {
                    cashExpense += t.amount;
                }
            }
        });

        // Convert to arrays for table
        const incomeRows = Object.entries(incomeMap).map(([category, amount]) => [category, formatCurrency(amount).replace('₹', '')]);
        const expenseRows = Object.entries(expenseMap).map(([category, amount]) => [category, formatCurrency(amount).replace('₹', '')]);

        // Add Subtotals
        incomeRows.push(['  - Bank Income', formatCurrency(bankIncome).replace('₹', '')]);
        incomeRows.push(['  - Cash Income', formatCurrency(cashIncome).replace('₹', '')]);
        incomeRows.push(['Total Income', formatCurrency(totalIncome).replace('₹', '')]);

        expenseRows.push(['  - Bank Expenses', formatCurrency(bankExpense).replace('₹', '')]);
        expenseRows.push(['  - Cash Expenses', formatCurrency(cashExpense).replace('₹', '')]);
        expenseRows.push(['Total Expenses', formatCurrency(totalExpense).replace('₹', '')]);

        const commonTableStyles = {
            theme: 'grid',
            headStyles: { fillColor: [240, 240, 240], textColor: 50, fontStyle: 'bold' },
            styles: { fontSize: 10, cellPadding: 3 },
            columnStyles: {
                0: { cellWidth: 80 }, // Category
                1: { cellWidth: 40, halign: 'right', fontStyle: 'bold' } // Amount
            }
        };

        // --- 4. Income Section ---
        if (incomeRows.length > 3) { // >3 because of 3 subtotal/split rows pushed
            doc.setFontSize(14);
            doc.setTextColor(22, 163, 74); // Green
            doc.setFont(undefined, 'bold');
            doc.text("Income Summary", 14, currentY);
            currentY += 5;

            autoTable(doc, {
                ...commonTableStyles,
                head: [['Category', 'Amount']],
                body: incomeRows,
                startY: currentY,
                didParseCell: (data) => {
                    if (data.row.index === incomeRows.length - 1) {
                         data.cell.styles.fontStyle = 'bold';
                         data.cell.styles.fillColor = [240, 253, 244];
                    } else if (data.row.index === incomeRows.length - 2 || data.row.index === incomeRows.length - 3) {
                         data.cell.styles.fontStyle = 'italic';
                         data.cell.styles.textColor = 100;
                    }
                }
            });
            currentY = doc.lastAutoTable.finalY + 15;
        }

        // --- 5. Expense Section ---
        if (expenseRows.length > 3) {
            // Check page break
            if (currentY > 250) {
                doc.addPage();
                currentY = 20;
            }

            doc.setFontSize(14);
            doc.setTextColor(220, 38, 38); // Red
            doc.setFont(undefined, 'bold');
            doc.text("Expense Summary", 14, currentY);
            currentY += 5;

            autoTable(doc, {
                ...commonTableStyles,
                head: [['Category', 'Amount']],
                body: expenseRows,
                startY: currentY,
                didParseCell: (data) => {
                     if (data.row.index === expenseRows.length - 1) {
                          data.cell.styles.fontStyle = 'bold';
                          data.cell.styles.fillColor = [254, 242, 242];
                     } else if (data.row.index === expenseRows.length - 2 || data.row.index === expenseRows.length - 3) {
                          data.cell.styles.fontStyle = 'italic';
                          data.cell.styles.textColor = 100;
                     }
                }
            });
            currentY = doc.lastAutoTable.finalY + 15;
        }

        // --- 6. Summary Footer ---
        if (currentY > 230) {
            doc.addPage();
            currentY = 20;
        }

        doc.setDrawColor(200);
        doc.line(14, currentY, pageWidth - 14, currentY);
        currentY += 10;

        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.setFont(undefined, 'bold');
        doc.text("Net Summary", 14, currentY);
        currentY += 10;

        const summaryX = 14;
        const valueX = 70;
        const lineHeight = 8;
        
        doc.setFont(undefined, 'normal');
        doc.setFontSize(11);

        const netBal = totalIncome - totalExpense;
        const closingBal = openingBal + netBal;
        
        const bankClosingBal = reportSummary?.bankClosingBalance || 0;
        const cashClosingBal = reportSummary?.cashClosingBalance || 0;

        doc.text("Net Profit/Loss:", summaryX, currentY);
        doc.setTextColor(netBal >= 0 ? 'green' : 'red');
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(netBal), valueX, currentY);
        
        currentY += lineHeight;
        doc.setTextColor(0);

        doc.setFontSize(13);
        currentY += 5;
        doc.text("Total Closing Balance:", summaryX, currentY);
        
        if (closingBal >= 0) doc.setTextColor(22, 163, 74);
        else doc.setTextColor(220, 38, 38);
        
        doc.text(formatCurrency(closingBal), valueX + 5, currentY);
        
        // Add Cash and Bank Closing Balances
        currentY += lineHeight;
        doc.setFontSize(11);
        doc.setTextColor(0);
        doc.text("Closing Bank Balance:", summaryX, currentY);
        doc.setFont(undefined, 'normal');
        doc.text(formatCurrency(bankClosingBal), valueX + 5, currentY);

        currentY += lineHeight;
        doc.setFont(undefined, 'bold');
        doc.text("Closing Cash Balance:", summaryX, currentY);
        doc.setFont(undefined, 'normal');
        doc.text(formatCurrency(cashClosingBal), valueX + 5, currentY);

        window.open(doc.output('bloburl'), '_blank');
    };

    const handleExportPDF = () => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;
        
        // --- 1. Header Section ---
        doc.setFontSize(22);
        doc.setFont(undefined, 'bold');
        
        let reportTitle = "Monthly Transaction Report";
        let dateStr = "";

        if (reportType === 'month') {
            reportTitle = "Monthly Transaction Report";
            dateStr = new Date(filterMonth).toLocaleDateString('default', { month: 'long', year: 'numeric' });
        } else if (reportType === 'year') {
            reportTitle = "Annual Transaction Report";
            dateStr = `Year ${filterYear}`;
        } else if (reportType === 'custom') {
            reportTitle = "Custom Date Range Report";
            const s = new Date(customRange.start).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' });
            const e = new Date(customRange.end).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' });
            dateStr = `${s} to ${e}`;
        }

        doc.text(reportTitle, 14, 20);
        
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.setFont(undefined, 'normal');
        doc.text(`Period: ${dateStr}`, 14, 28);
        
        doc.setDrawColor(200);
        doc.line(14, 32, pageWidth - 14, 32);

        // --- 2. Financial Overview (Balances) ---
        let currentY = 42;
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.setFont(undefined, 'bold');
        doc.text("Financial Overview", 14, currentY);
        
        currentY += 8;
        doc.setFontSize(11);
        doc.setFont(undefined, 'normal');
        
        // Opening Balance
        const openingBal = reportSummary?.openingBalance || 0;
        const bankOpeningBal = reportSummary?.bankOpeningBalance || 0;
        const cashOpeningBal = reportSummary?.cashOpeningBalance || 0;

        doc.text("Total Opening Balance:", 14, currentY);
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(openingBal), 65, currentY);
        doc.setFont(undefined, 'normal');

        currentY += 7;
        doc.text("Opening Bank Balance:", 14, currentY);
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(bankOpeningBal), 65, currentY);
        doc.setFont(undefined, 'normal');

        currentY += 7;
        doc.text("Opening Cash Balance:", 14, currentY);
        doc.setFont(undefined, 'bold');
        doc.text(formatCurrency(cashOpeningBal), 65, currentY);
        doc.setFont(undefined, 'normal');

        currentY += 15;

        // --- 3. Data Preparation ---
        const incomeTxns = filteredTransactions.filter(t => t.type === 'income');
        const expenseTxns = filteredTransactions.filter(t => t.type === 'expense');

        const incomeTotal = incomeTxns.reduce((sum, t) => sum + t.amount, 0);
        const expenseTotal = expenseTxns.reduce((sum, t) => sum + t.amount, 0);

        const bankIncome = incomeTxns.filter(t => t.transactionType === 'bank').reduce((sum, t) => sum + t.amount, 0);
        const cashIncome = incomeTxns.filter(t => t.transactionType === 'cash').reduce((sum, t) => sum + t.amount, 0);
        const bankExpense = expenseTxns.filter(t => t.transactionType === 'bank').reduce((sum, t) => sum + t.amount, 0);
        const cashExpense = expenseTxns.filter(t => t.transactionType === 'cash').reduce((sum, t) => sum + t.amount, 0);

        // Define Table Columns with Fixed Widths
        const columns = [
            { header: 'Date', dataKey: 'date' },
            { header: 'Category', dataKey: 'category' },
            { header: 'Remarks', dataKey: 'remarks' },
            { header: 'Amount', dataKey: 'amount' }
        ];

        const commonTableStyles = {
            theme: 'grid',
            headStyles: { fillColor: [240, 240, 240], textColor: 50, fontStyle: 'bold' },
            styles: { fontSize: 10, cellPadding: 3, overflow: 'linebreak' },
            columnStyles: {
                date: { cellWidth: 30 },
                category: { cellWidth: 40 },
                remarks: { cellWidth: 80 },
                amount: { cellWidth: 35, halign: 'right', fontStyle: 'bold' }
            }
        };

        // --- 4. Income Section ---
        if (incomeTxns.length > 0) {
            doc.setFontSize(14);
            doc.setTextColor(22, 163, 74); // Green
            doc.setFont(undefined, 'bold');
            doc.text("Income", 14, currentY);
            currentY += 5; // Spacing for table

            const incomeRows = incomeTxns.map(t => ({
                date: new Date(t.date).toLocaleDateString(),
                category: t.category,
                remarks: t.remarks || '-',
                amount: formatCurrency(t.amount).replace('₹', '') // Clean number
            }));

            // Subtotal Row
            incomeRows.push({
                date: '',
                category: '',
                remarks: 'Total Income',
                amount: formatCurrency(incomeTotal).replace('₹', '')
            });

            autoTable(doc, {
                ...commonTableStyles,
                body: incomeRows,
                startY: currentY,
                columns: columns,
                didParseCell: (data) => {
                    // Highlight Subtotal Row
                    if (data.row.index === incomeRows.length - 1) {
                        data.cell.styles.fontStyle = 'bold';
                        data.cell.styles.fillColor = [240, 253, 244]; // Light green bg
                    }
                }
            });

            currentY = doc.lastAutoTable.finalY + 15;
        }

        // --- 5. Expense Section ---
        if (expenseTxns.length > 0) {
            // Check for page break needed
            if (currentY > 250) {
                doc.addPage();
                currentY = 20;
            }

            doc.setFontSize(14);
            doc.setTextColor(220, 38, 38); // Red
            doc.setFont(undefined, 'bold');
            doc.text("Expenses", 14, currentY);
            currentY += 5;

            const expenseRows = expenseTxns.map(t => ({
                date: new Date(t.date).toLocaleDateString(),
                category: t.category,
                remarks: t.remarks || '-',
                amount: formatCurrency(t.amount).replace('₹', '')
            }));

            // Subtotal Row
            expenseRows.push({
                date: '',
                category: '',
                remarks: 'Total Expenses',
                amount: formatCurrency(expenseTotal).replace('₹', '')
            });

            autoTable(doc, {
                ...commonTableStyles,
                body: expenseRows,
                startY: currentY,
                columns: columns,
                didParseCell: (data) => {
                    if (data.row.index === expenseRows.length - 1) {
                        data.cell.styles.fontStyle = 'bold';
                        data.cell.styles.fillColor = [254, 242, 242]; // Light red bg
                    }
                }
            });

            currentY = doc.lastAutoTable.finalY + 15;
        }

        // --- 6. Summary Section ---
        if (currentY > 230) {
            doc.addPage();
            currentY = 20;
        }

        doc.setDrawColor(200);
        doc.line(14, currentY, pageWidth - 14, currentY);
        currentY += 10;

        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.setFont(undefined, 'bold');
        doc.text("Summary", 14, currentY);
        currentY += 10;

        const summaryX = 14;
        const valueX = 70;
        const lineHeight = 8;
        
        doc.setFont(undefined, 'normal');
        doc.setFontSize(11);

        doc.text("Total Income:", summaryX, currentY);
        doc.text(formatCurrency(incomeTotal), valueX, currentY);
        currentY += lineHeight;

        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text("  - Bank:", summaryX, currentY);
        doc.text(formatCurrency(bankIncome), valueX, currentY);
        currentY += lineHeight;
        doc.text("  - Cash:", summaryX, currentY);
        doc.text(formatCurrency(cashIncome), valueX, currentY);
        currentY += lineHeight;

        doc.setFontSize(11);
        doc.setTextColor(0);
        doc.text("Total Expenses:", summaryX, currentY);
        doc.text(formatCurrency(expenseTotal), valueX, currentY);
        currentY += lineHeight;

        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text("  - Bank:", summaryX, currentY);
        doc.text(formatCurrency(bankExpense), valueX, currentY);
        currentY += lineHeight;
        doc.text("  - Cash:", summaryX, currentY);
        doc.text(formatCurrency(cashExpense), valueX, currentY);
        currentY += lineHeight;

        doc.setFontSize(11);
        doc.setTextColor(0);

        const netBal = incomeTotal - expenseTotal;
        const closingBal = openingBal + netBal;

        const bankClosingBal = reportSummary?.bankClosingBalance || 0;
        const cashClosingBal = reportSummary?.cashClosingBalance || 0;

        doc.setFont(undefined, 'bold');
        doc.text("Net Balance:", summaryX, currentY);
        doc.setTextColor(netBal >= 0 ? 'green' : 'red');
        doc.text(formatCurrency(netBal), valueX, currentY);
        currentY += lineHeight;

        doc.setTextColor(0);
        doc.setFontSize(13);
        currentY += 5;
        doc.text("Total Closing Balance:", summaryX, currentY);
        
        if (closingBal >= 0) doc.setTextColor(22, 163, 74);
        else doc.setTextColor(220, 38, 38);
        
        doc.text(formatCurrency(closingBal), valueX + 5, currentY);

        // Add Cash and Bank Closing Balances
        currentY += lineHeight;
        doc.setFontSize(11);
        doc.setTextColor(0);
        doc.setFont(undefined, 'normal');
        doc.text("Closing Bank Balance:", summaryX, currentY);
        doc.text(formatCurrency(bankClosingBal), valueX + 5, currentY);

        currentY += lineHeight;
        doc.setFont(undefined, 'bold');
        doc.text("Closing Cash Balance:", summaryX, currentY);
        doc.setFont(undefined, 'normal');
        doc.text(formatCurrency(cashClosingBal), valueX + 5, currentY);

        // Open PDF
        const pdfOutput = doc.output('bloburl');
        window.open(pdfOutput, '_blank');
    };

    const handleExportCSV = () => {
        const csvRows = [];
        const headers = ["Date", "Category", "Type", "Amount", "Remarks"];
        csvRows.push(headers.join(','));

        filteredTransactions.forEach(t => {
            const values = [
                new Date(t.date).toLocaleDateString(),
                t.category,
                t.type,
                t.type === 'expense' ? -t.amount : t.amount,
                `"${t.remarks || ''}"`
            ];
            csvRows.push(values.join(','));
        });

        const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
        saveAs(blob, `Temple_Manager_Report_${filterMonth}.csv`);
    };

    const handlePrint = () => {
        window.print();
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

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

    const [deleteId, setDeleteId] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const handleDeleteClick = (id) => {
        setDeleteId(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteId) return;

        try {
            await axios.delete(`${API_URL}/transactions/${deleteId}`);
            // Refresh list
            let params = {};
             if (reportType === 'month') {
                params.month = filterMonth;
            } else if (reportType === 'year') {
                params.year = filterYear;
            } else if (reportType === 'custom' && customRange.start && customRange.end) {
                 params.startDate = customRange.start;
                 params.endDate = customRange.end;
            }

            const res = await axios.get(`${API_URL}/transactions`, { params });
            setTransactions(res.data);
            setIsDeleteModalOpen(false);
            setDeleteId(null);
        } catch (err) {
            console.error("Error deleting transaction", err);
            alert("Failed to delete transaction");
        }
    };

    return (
        <div className="space-y-8 animate-fade-in pb-12 print:p-0">
            {/* Header & Controls */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 print:hidden">
                <div>
                     <h1 className="text-3xl font-bold text-white flex items-center gap-2">
                        <FileText className="text-neon-purple shadow-glow-purple" />
                         {reportType === 'month' && 'Monthly Reports'}
                         {reportType === 'year' && 'Yearly Reports'}
                         {reportType === 'custom' && 'Custom Reports'}
                    </h1>
                     <p className="text-slate-400 mt-1">
                        {reportType === 'month' && `Financial insigths for ${new Date(filterMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}`}
                        {reportType === 'year' && `Financial insights for Year ${filterYear}`}
                        {reportType === 'custom' && 'Custom Date Range Statement'}
                    </p>
                </div>
               
                <div className="flex flex-col lg:flex-row items-center gap-4 w-full xl:w-auto">
                    
                    {/* Report Controls Container */}
                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto p-1.5 bg-white/5 rounded-2xl border border-white/10">
                        {/* Type Toggle */}
                        <div className="flex bg-black/40 rounded-xl p-1 shrink-0">
                            <button 
                                onClick={() => setReportType('month')}
                                className={`px-3 py-2 text-sm font-bold rounded-lg transition-all ${reportType === 'month' ? 'bg-neon-purple text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                Month
                            </button>
                            <button 
                                onClick={() => setReportType('year')}
                                className={`px-3 py-2 text-sm font-bold rounded-lg transition-all ${reportType === 'year' ? 'bg-neon-purple text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                Year
                            </button>
                            <button 
                                onClick={() => setReportType('custom')}
                                className={`px-3 py-2 text-sm font-bold rounded-lg transition-all ${reportType === 'custom' ? 'bg-neon-purple text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                            >
                                Custom
                            </button>
                        </div>

                        {/* Date Inputs based on Type */}
                        <div className="flex items-center gap-2">
                            {reportType === 'month' && (
                                <div className="flex items-center gap-2 bg-black/20 px-2 py-1.5 rounded-xl border border-white/5 w-full sm:w-auto">
                                    <button onClick={handlePrevMonth} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"><ChevronLeft size={18}/></button>
                                    <input 
                                        type="month" 
                                        value={filterMonth}
                                        onChange={(e) => setFilterMonth(e.target.value)}
                                        className="bg-transparent border-none text-white text-sm font-bold focus:ring-0 cursor-pointer text-center w-[130px]"
                                        style={{ colorScheme: 'dark' }}
                                    />
                                    <button onClick={handleNextMonth} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"><ChevronRight size={18}/></button>
                                </div>
                            )}

                            {reportType === 'year' && (
                                <div className="flex items-center gap-2 bg-black/20 px-4 py-1.5 rounded-xl border border-white/5 w-full sm:w-auto">
                                    <select 
                                        value={filterYear}
                                        onChange={(e) => setFilterYear(e.target.value)}
                                        className="bg-transparent border-none text-white text-sm font-bold focus:ring-0 cursor-pointer w-full text-center appearance-none"
                                    >
                                        {Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i).map(y => (
                                            <option key={y} value={y} className="bg-slate-800 text-white">{y}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                             {reportType === 'custom' && (
                                <div className="flex items-center gap-2 w-full sm:w-auto">
                                    <div className="flex items-center gap-2 bg-black/20 px-3 py-1.5 rounded-xl border border-white/5">
                                        <input 
                                            type="date"
                                            value={customRange.start}
                                            onChange={(e) => setCustomRange(prev => ({ ...prev, start: e.target.value }))}
                                            className="bg-transparent border-none text-white text-xs font-bold focus:ring-0 cursor-pointer w-[100px]"
                                            style={{ colorScheme: 'dark' }}
                                        />
                                        <span className="text-slate-500">-</span>
                                        <input 
                                            type="date"
                                            value={customRange.end}
                                            onChange={(e) => setCustomRange(prev => ({ ...prev, end: e.target.value }))}
                                            className="bg-transparent border-none text-white text-xs font-bold focus:ring-0 cursor-pointer w-[100px]"
                                            style={{ colorScheme: 'dark' }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 w-full lg:w-auto justify-end">
                        <button onClick={handlePrint} className="p-2.5 bg-glass-surface border border-glass-border text-slate-400 rounded-xl hover:bg-white/10 hover:text-white transition-colors shadow-sm" title="Print">
                            <Printer size={18} />
                        </button>
                        <button onClick={handleExportCSV} className="p-2.5 bg-glass-surface border border-glass-border text-slate-400 rounded-xl hover:bg-white/10 hover:text-white transition-colors shadow-sm" title="Export CSV">
                            <FileSpreadsheet size={18} />
                        </button>
                        <button onClick={handleExportSummaryPDF} className="p-2.5 bg-neon-blue/20 border border-neon-blue/50 text-neon-blue rounded-xl hover:bg-neon-blue hover:text-white transition-colors shadow-lg font-bold text-sm" title="Export Summary PDF">
                             <FileText size={18} />
                             <span className="hidden sm:inline ml-2">Summary PDF</span>
                        </button>
                        <button onClick={handleExportPDF} className="flex-1 lg:flex-none justify-center flex items-center px-5 py-2.5 bg-neon-purple text-white rounded-xl text-sm font-bold shadow-glow-purple hover:bg-purple-600 transition-all gap-2 transform hover:scale-105 active:scale-95">
                            <Download size={18} />
                            <span>Export Detailed PDF</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Validation Error Message */}
             {reportType === 'custom' && (() => {
                const start = new Date(customRange.start);
                const end = new Date(customRange.end);
                const diffTime = Math.abs(end - start);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays > 365 ? (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-3 rounded-xl flex items-center gap-2 text-sm animate-pulse">
                        <X size={16} />
                        <span>Date range cannot exceed 365 days. Please adjust your selection.</span>
                    </div>
                ) : null;
            })()}

            {/* Financial Insights Section */}
            <div className="space-y-6 print:hidden">
                {/* Metric Tiles */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="glass-card p-6 rounded-2xl flex items-start justify-between hover:bg-white/10 transition-colors duration-300">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Net Profit</p>
                            <h3 className={`text-2xl font-bold mt-1 ${netProfit >= 0 ? 'text-neon-green' : 'text-neon-pink'}`}>
                                {formatCurrency(netProfit)}
                            </h3>
                        </div>
                        <div className={`p-3 rounded-xl ${netProfit >= 0 ? 'bg-neon-green/10 text-neon-green' : 'bg-neon-pink/10 text-neon-pink'}`}>
                            {netProfit >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                        </div>
                    </div>

                    <div className="glass-card p-6 rounded-2xl flex items-start justify-between hover:bg-white/10 transition-colors duration-300">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Highest Expense</p>
                            <h3 className="text-2xl font-bold text-white mt-1">{highestExpenseCategory}</h3>
                        </div>
                        <div className="p-3 bg-neon-pink/10 text-neon-pink rounded-xl">
                            <DollarSign size={20} />
                        </div>
                    </div>

                    <div className="glass-card p-6 rounded-2xl flex items-start justify-between hover:bg-white/10 transition-colors duration-300">
                        <div>
                            <p className="text-sm font-medium text-slate-400">Total Transactions</p>
                            <h3 className="text-2xl font-bold text-white mt-1">{filteredTransactions.length}</h3>
                        </div>
                        <div className="p-3 bg-neon-blue/10 text-neon-blue rounded-xl">
                            <Activity size={20} />
                        </div>
                    </div>
                </div>

                {/* Charts Section */}
                {filteredTransactions.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Expense Breakdown Donut */}
                        <div className="glass-card p-6 rounded-2xl h-[350px] flex flex-col">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-white">Breakdown</h3>
                                <div className="flex bg-black/40 p-1 rounded-xl border border-white/5">
                                    <button 
                                        onClick={() => setBreakdownType('income')}
                                        className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${breakdownType === 'income' ? 'bg-neon-green/20 text-neon-green shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                                    >
                                        Income
                                    </button>
                                    <button 
                                        onClick={() => setBreakdownType('expense')}
                                        className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${breakdownType === 'expense' ? 'bg-neon-pink/20 text-neon-pink shadow-[0_0_10px_rgba(236,72,153,0.2)]' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                                    >
                                        Expense
                                    </button>
                                </div>
                            </div>
                            
                            <div className="flex-1 w-full min-h-0 flex gap-4">
                                {/* Chart Area */}
                                <div className="flex-1 min-w-0 h-full relative">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={currentBreakdownData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {currentBreakdownData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <RechartsTooltip 
                                                formatter={(value) => formatCurrency(value)} 
                                                contentStyle={{ backgroundColor: '#1E2235', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                                                itemStyle={{ color: '#fff' }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    {/* Center Text */}
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                        <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">Total</span>
                                        <span className={`text-lg font-bold ${breakdownType === 'income' ? 'text-neon-green' : 'text-neon-pink'}`}>
                                            {formatCurrency(currentBreakdownData.reduce((acc, curr) => acc + curr.value, 0))}
                                        </span>
                                    </div>
                                </div>

                                {/* Scrollable Legend */}
                                <div className="w-[40%] pl-4 border-l border-white/5 overflow-y-auto custom-scrollbar pr-2">
                                    <div className="space-y-3">
                                        {currentBreakdownData.map((entry, index) => (
                                            <div key={index} className="flex items-start gap-2 text-sm group">
                                                <div 
                                                    className="w-3 h-3 rounded-full mt-1 shrink-0 shadow-[0_0_8px_rgba(0,0,0,0.5)]" 
                                                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                                ></div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-slate-300 truncate font-medium group-hover:text-white transition-colors" title={entry.name}>
                                                        {entry.name}
                                                    </p>
                                                    <p className="text-slate-500 text-xs">
                                                        {formatCurrency(entry.value)}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Cash Flow Bar Chart */}
                        <div className="glass-card p-6 rounded-2xl h-[350px] flex flex-col">
                            <h3 className="font-bold text-white mb-4">Cash Flow</h3>
                            <div className="flex-1 w-full min-h-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={cashFlowData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.1)" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                                        <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `₹${val/1000}k`} tick={{ fill: '#94a3b8' }} />
                                        <RechartsTooltip 
                                            formatter={(value) => formatCurrency(value)} 
                                            cursor={{fill: 'rgba(255,255,255,0.05)'}}
                                            contentStyle={{ backgroundColor: '#1E2235', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                                            itemStyle={{ color: '#fff' }}
                                            labelStyle={{ color: '#94a3b8' }}
                                        />
                                        <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                                            {cashFlowData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.name === 'Income' ? '#00FF94' : '#FF2E93'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Transactions Table Card */}
            <div className="glass-card rounded-2xl overflow-hidden flex flex-col mb-20 animate-slide-up">
                <div className="p-6 border-b border-white/10 flex flex-col md:flex-row justify-between items-center gap-4 bg-white/5">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <h3 className="font-bold text-white whitespace-nowrap">Detailed Statement</h3>
                         <span className="text-xs text-neon-cyan uppercase tracking-widest font-bold px-2 py-1 bg-neon-cyan/10 rounded-md border border-neon-cyan/20">
                            {filteredTransactions.length} Records
                        </span>
                    </div>

                     {/* Filter Controls within the Card Header */}
                    <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                         <div className="relative flex-1 md:w-64 group">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-neon-purple transition-colors h-4 w-4" />
                            <input
                                type="text"
                                placeholder="Search transactions..."
                                className="w-full pl-9 pr-4 py-2 bg-black/20 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-1 focus:ring-neon-purple focus:border-neon-purple transition-all font-medium placeholder:text-slate-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        
                        <div className="relative group">
                           <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="appearance-none w-full pl-4 pr-10 py-2 bg-black/20 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:ring-1 focus:ring-neon-purple focus:border-neon-purple transition-all font-medium cursor-pointer"
                            >
                                {categories.map(cat => (
                                    <option key={cat} value={cat} className="bg-midnight text-white">{cat}</option>
                                ))}
                            </select>
                             <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-slate-400 group-focus-within:text-neon-purple">
                                <Filter className="h-4 w-4" />
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-white/5 text-slate-400 font-semibold border-b border-white/10">
                            <tr>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4">Details</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                                <th className="px-6 py-4 text-center print:hidden">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        No transactions found matching your criteria.
                                    </td>
                                </tr>
                            ) : filteredTransactions.map((t, idx) => (
                                <tr key={t._id || idx} className="hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-3 text-white font-medium">
                                        {new Date(t.date).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                            t.type === 'income' 
                                            ? 'bg-neon-green/10 text-neon-green border-neon-green/20' 
                                            : 'bg-neon-pink/10 text-neon-pink border-neon-pink/20'
                                        }`}>
                                            {t.category}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3">
                                        <div className="text-slate-400 truncate max-w-xs" title={t.remarks}>
                                            {t.remarks || '-'}
                                        </div>
                                    </td>
                                    <td className={`px-6 py-3 text-right font-bold text-lg ${
                                        t.type === 'income' ? 'text-neon-green' : 'text-neon-pink'
                                    }`}>
                                        {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount)}
                                    </td>
                                    <td className="px-6 py-3 text-center print:hidden">
                                        <div className="flex justify-center gap-2">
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
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

            {/* Footer Summary */}
                <div className="bg-white/5 border-t border-white/10 p-4 flex justify-end items-center gap-6">
                    <div className="text-right">
                        <span className="block text-xs text-slate-400 font-medium uppercase tracking-wider">Net Balance</span>
                        <span className={`font-bold text-2xl ${netProfit >= 0 ? 'text-neon-green' : 'text-neon-pink'}`}>
                           {formatCurrency(netProfit)}
                        </span>
                    </div>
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

export default ReportView;
