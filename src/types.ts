import { CATEGORIES } from './constants';

export type Category = typeof CATEGORIES[number];

export interface Transaction {
    id: string;
    date: string;
    description: string;
    amount: number;
    category: Category;
    type: 'debit' | 'credit';
}

export interface ParseResult {
    fileName: string;
    transactions: Transaction[];
    totalDebits: number;
    totalCredits: number;
}
