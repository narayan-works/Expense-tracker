import React from 'react';
import type { Transaction, Category } from '../types';
import { ChevronDown, AlertCircle, Check } from 'lucide-react';

interface ReviewPanelProps {
    transactions: Transaction[];
    onCategoryChange: (id: string, newCategory: Category) => void;
    onExampleApprove: () => void;
}

const CATEGORIES: Category[] = [
    'Rent+Util', 'Food', 'Groceries', 'Transport', 'Entertainment', 'Shopping',
    'Credit Card Payment', 'Internal Transfer', 'Tuition', 'Earnings', 'Credited Amount'
];

export const ReviewPanel: React.FC<ReviewPanelProps> = ({ transactions, onCategoryChange, onExampleApprove }) => {
    const uncategorizedCount = transactions.length;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-4">
                <div className="p-3 bg-amber-100 text-amber-600 rounded-xl shrink-0">
                    <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-amber-900">Review Needed</h3>
                    <p className="text-amber-700 mt-1">
                        We found <strong>{uncategorizedCount}</strong> transactions that couldn't be automatically categorized.
                        Please assign a category to each one below.
                    </p>
                </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm border border-white/20 rounded-2xl shadow-lg shadow-indigo-500/5 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50/50 border-b border-indigo-50 text-xs font-semibold text-slate-500 uppercase">
                            <tr>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Description</th>
                                <th className="px-6 py-4 text-right">Amount</th>
                                <th className="px-6 py-4">Assign Category</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-indigo-50">
                            {transactions.map((tx) => (
                                <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-6 py-4 font-medium text-slate-900 tabular-nums">{tx.date}</td>
                                    <td className="px-6 py-4 text-slate-700 max-w-sm truncate" title={tx.description}>{tx.description}</td>
                                    <td className={`px-6 py-4 text-right font-bold tabular-nums ${tx.amount < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                        {tx.amount < 0 ? '-' : '+'}${Math.abs(tx.amount).toFixed(2)}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="relative">
                                            <select
                                                value={tx.category === 'Uncategorized' ? '' : tx.category}
                                                onChange={(e) => onCategoryChange(tx.id, e.target.value as Category)}
                                                className="appearance-none w-full pl-3 pr-10 py-2 rounded-xl border border-slate-200 text-slate-700 bg-white hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm cursor-pointer font-medium text-xs transition-all"
                                            >
                                                <option value="" disabled>Select Category...</option>
                                                {CATEGORIES.map(cat => (
                                                    <option key={cat} value={cat}>{cat}</option>
                                                ))}
                                            </select>
                                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex justify-end">
                <button
                    onClick={onExampleApprove}
                    disabled={transactions.some(t => t.category === 'Uncategorized')}
                    className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:-translate-y-0.5 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:shadow-none"
                >
                    <Check className="w-5 h-5" />
                    Approve & Continue
                </button>
            </div>
        </div>
    );
};
