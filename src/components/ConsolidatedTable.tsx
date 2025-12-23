import React, { useMemo } from 'react';
import type { Transaction } from '../types';
import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface ConsolidatedTableProps {
    transactions: Transaction[];
}

export const ConsolidatedTable: React.FC<ConsolidatedTableProps> = ({ transactions }) => {
    const [copied, setCopied] = useState(false);

    const aggregated = useMemo(() => {
        const acc: Record<string, number> = {};
        transactions.forEach(tx => {
            // Strict Signed Summation to ensure transfers cancel out
            const amount = tx.type === 'debit' ? -Math.abs(tx.amount) : Math.abs(tx.amount);

            if (!acc[tx.category]) acc[tx.category] = 0;
            acc[tx.category] += amount;
        });
        return acc;
    }, [transactions]);

    const categories = [
        'Rent+Util', 'Food', 'Groceries', 'Transport', 'Entertainment', 'Shopping',
        'Credit Card Payment', 'Tuition', 'Earnings', 'Credited Amount',
        'Internal Transfer', 'Uncategorized'
    ];

    // Determine the statement month/year for the header
    const dateHeader = useMemo(() => {
        if (transactions.length === 0) return 'Amount';
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        // Parse the first transaction's date (MM/DD)
        const firstDate = transactions[0].date;
        const monthNum = parseInt(firstDate.split('/')[0], 10);

        if (!isNaN(monthNum) && monthNum >= 1 && monthNum <= 12) {
            const currentYear = new Date().getFullYear();
            return `${months[monthNum - 1]} ${currentYear}`;
        }
        return 'Amount';
    }, [transactions]);

    const copyToClipboard = () => {
        const header = `Category\t${dateHeader}`;
        const rows = categories.map(cat => `${cat}\t${(aggregated[cat] || 0).toFixed(2)}`).join('\n');
        navigator.clipboard.writeText(`${header}\n${rows}\nTotal Flow\t${Object.values(aggregated).reduce((a, b) => a + b, 0).toFixed(2)}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in zoom-in duration-500">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="font-bold text-slate-800">Consolidated Monthly Summary</h3>
                <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-lg hover:border-indigo-300 hover:text-indigo-600 transition-colors shadow-sm"
                >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : 'Copy Table'}
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50/50 border-b border-slate-100">
                        <tr>
                            <th className="px-6 py-3 w-1/2">Category</th>
                            <th className="px-6 py-3 w-1/2 text-right">Total Amount</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {categories.map(cat => (
                            <tr key={cat} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-3 font-medium text-slate-700">{cat}</td>
                                <td className="px-6 py-3 text-right font-mono text-slate-900">
                                    ${(aggregated[cat] || 0).toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="bg-slate-50 font-bold text-slate-900">
                        <tr>
                            <td className="px-6 py-3">Total Flow</td>
                            <td className="px-6 py-3 text-right">
                                ${Object.values(aggregated).reduce((a, b) => a + b, 0).toFixed(2)}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
};
