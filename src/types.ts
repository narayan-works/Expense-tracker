export type Category =
    | 'Rent+Util'
    | 'Food'
    | 'Transport'
    | 'Entertainment'
    | 'Shopping'
    | 'Credit Card Payment'
    | 'Tuition'
    | 'Earnings'
    | 'Credited Amount'
    | 'Groceries'
    | 'Internal Transfer'
    | 'Uncategorized';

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
