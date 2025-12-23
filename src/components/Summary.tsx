import React, { useMemo } from 'react';
import type { Transaction } from '../types';
import { Wallet, TrendingDown, TrendingUp, PieChart } from 'lucide-react';

interface SummaryProps {
    transactions: Transaction[];
}

export const Summary: React.FC<SummaryProps> = ({ transactions }) => {
    const stats = useMemo(() => {
        let totalIncome = 0;
        let totalExpenses = 0;
        const byCategory: Record<string, number> = {};

        transactions.forEach(tx => {
            // Exclude Internal Transfers and Credit Card Payments from overall Income/Expense flow
            // to avoid double counting or non-expense movements.
            if (tx.category === 'Internal Transfer' || tx.category === 'Credit Card Payment') return;

            const amount = Math.abs(tx.amount);
            if (tx.type === 'credit') {
                totalIncome += amount;
            } else {
                totalExpenses += amount;

                // Track expenses by category
                if (!byCategory[tx.category]) byCategory[tx.category] = 0;
                byCategory[tx.category] += amount;
            }
        });

        return { totalIncome, totalExpenses, byCategory };
    }, [transactions]);

    const categoryBreakdown = Object.entries(stats.byCategory)
        .sort(([, a], [, b]) => b - a); // Sort by highest expense

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Overview Cards */}
            <div className="space-y-4">
                <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl border border-white/20 shadow-lg shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                            <TrendingUp className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-slate-500">Total Income</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-800 tracking-tight">${stats.totalIncome.toFixed(2)}</p>
                </div>

                <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl border border-white/20 shadow-lg shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
                            <TrendingDown className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-slate-500">Total Expenses</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-800 tracking-tight">${stats.totalExpenses.toFixed(2)}</p>
                </div>

                <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl border border-slate-700 shadow-xl shadow-slate-900/20 text-white hover:-translate-y-1 transition-all duration-300">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2.5 bg-slate-700/50 text-indigo-300 rounded-xl backdrop-blur-sm border border-slate-600">
                            <Wallet className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-medium text-slate-400">Net Monthly Savings</h3>
                    </div>
                    <p className="text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300">
                        {(stats.totalIncome - stats.totalExpenses) >= 0 ? '+' : '-'}${Math.abs(stats.totalIncome - stats.totalExpenses).toFixed(2)}
                    </p>
                </div>
            </div>

            {/* Category Breakdown */}
            <div className="lg:col-span-2 bg-white/80 backdrop-blur-sm p-8 rounded-2xl border border-white/20 shadow-lg shadow-indigo-500/5 flex flex-col">
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                        <PieChart className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800">Expense Breakdown</h3>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 space-y-6 custom-scrollbar">
                    {categoryBreakdown.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400">
                            <p>No expenses yet</p>
                        </div>
                    ) : (
                        categoryBreakdown.map(([category, amount]) => {
                            const percentage = stats.totalExpenses > 0 ? (amount / stats.totalExpenses) * 100 : 0;
                            return (
                                <div key={category} className="group cursor-default">
                                    <div className="flex justify-between items-end mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-slate-700">{category}</span>
                                            <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                                {percentage.toFixed(1)}%
                                            </span>
                                        </div>
                                        <span className="text-sm font-bold text-slate-900">${amount.toFixed(2)}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                                        <div
                                            className="bg-gradient-to-r from-indigo-500 to-violet-500 h-full rounded-full transition-all duration-1000 ease-out group-hover:shadow-[0_0_12px_rgba(99,102,241,0.4)]"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};
