import React from 'react';
import type { Transaction, Category } from '../types';
import { clsx } from 'clsx';
import { ChevronDown, ArrowUpRight, ArrowDownLeft, Receipt } from 'lucide-react';

interface TransactionTableProps {
    transactions: Transaction[];
    onCategoryChange: (id: string, newCategory: Category) => void;
}

const CATEGORIES: Category[] = [
    'Rent+Util', 'Food', 'Groceries', 'Transport', 'Entertainment', 'Shopping',
    'Credit Card Payment', 'Internal Transfer', 'Tuition', 'Earnings', 'Credited Amount', 'Uncategorized'
];

export const TransactionTable: React.FC<TransactionTableProps> = ({ transactions, onCategoryChange }) => {
    return (
        <div className="overflow-hidden border border-white/20 rounded-2xl shadow-lg shadow-indigo-500/5 bg-white/80 backdrop-blur-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600">
                    <thead className="text-xs font-semibold text-slate-500 uppercase bg-slate-50/50 border-b border-indigo-50">
                        <tr>
                            <th className="px-6 py-5">Date</th>
                            <th className="px-6 py-5">Description</th>
                            <th className="px-6 py-5">Type</th>
                            <th className="px-6 py-5 text-right">Amount</th>
                            <th className="px-6 py-5">Category</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-50">
                        {transactions.map((tx) => (
                            <tr key={tx.id} className="group hover:bg-white/60 transition-colors">
                                <td className="px-6 py-4 font-medium text-slate-900 whitespace-nowrap tabular-nums">
                                    {tx.date}
                                </td>
                                <td className="px-6 py-4 max-w-md">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-500 transition-colors">
                                            <Receipt className="w-4 h-4" />
                                        </div>
                                        <span className="truncate font-medium text-slate-700" title={tx.description}>
                                            {tx.description}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    {tx.type === 'credit' ? (
                                        <div className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full text-xs font-semibold shadow-sm">
                                            <ArrowDownLeft className="w-3.5 h-3.5" />
                                            Income
                                        </div>
                                    ) : (
                                        <div className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full text-xs font-semibold shadow-sm">
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                            Expense
                                        </div>
                                    )}
                                </td>
                                <td className={clsx(
                                    "px-6 py-4 text-right font-bold tabular-nums",
                                    tx.type === 'credit' ? "text-emerald-600" : "text-slate-900"
                                )}>
                                    {tx.type === 'debit' ? '-' : '+'}${Math.abs(tx.amount).toFixed(2)}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="relative group/select">
                                        <select
                                            value={tx.category}
                                            onChange={(e) => onCategoryChange(tx.id, e.target.value as Category)}
                                            className={clsx(
                                                "appearance-none w-full pl-3 pr-10 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-sm hover:shadow",
                                                tx.category === 'Uncategorized'
                                                    ? "border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100"
                                                    : "border-slate-200 text-slate-700 bg-white hover:border-indigo-300"
                                            )}
                                        >
                                            {CATEGORIES.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                        <ChevronDown className={clsx(
                                            "absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors",
                                            tx.category === 'Uncategorized' ? "text-amber-400" : "text-slate-400 group-hover/select:text-indigo-500"
                                        )} />
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {transactions.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                                    No transactions found. Upload a statement to get started.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
