import * as pdfjsLib from 'pdfjs-dist';
import type { Transaction, Category } from '../types';
import { v4 as uuidv4 } from 'uuid';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

export const parseChasePDF = async (file: File): Promise<Transaction[]> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    // VISUAL LINE EXTRACTION STRATEGY
    // We group text items by their Y-coordinate to reconstruct the physical lines of the document.
    // This allows us to parse strictly line-by-line, avoiding issues with "Date-to-Date" scanning.

    let allLines: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const items = textContent.items as any[];

        // 1. Sort items: Top-to-Bottom (Y desc), then Left-to-Right (X asc)
        items.sort((a, b) => {
            const yDiff = b.transform[5] - a.transform[5];
            if (Math.abs(yDiff) > 5) return yDiff; // Different lines
            return a.transform[4] - b.transform[4]; // Same line, sort by X
        });

        // 2. Group into lines based on Y-coordinate tolerance
        let currentLineY = -9999;
        let currentLineText = '';

        items.forEach((item) => {
            const itemY = item.transform[5];

            // If significant Y change, start new line
            if (Math.abs(itemY - currentLineY) > 5) {
                if (currentLineText) allLines.push(currentLineText.trim());
                currentLineY = itemY;
                currentLineText = item.str;
            } else {
                // Same line, append with space
                // (Could potentially check x-distance for tighter merging, but space is safer)
                currentLineText += ' ' + item.str;
            }
        });
        // Push last line of page
        if (currentLineText) allLines.push(currentLineText.trim());
    }

    const transactions: Transaction[] = [];
    const seenTransactions = new Set<string>();

    // 3. Process each reconstructed line
    for (const line of allLines) {
        // Skip obvious junk headers
        if (line.toLowerCase().includes('transaction detail') ||
            line.toLowerCase().includes('opening balance') ||
            line.toLowerCase().includes('ending balance') ||
            line.toLowerCase().includes('total for this period') ||
            line.toLowerCase().includes('beginning balance') ||
            line.toLowerCase().includes('total withdrawals') ||
            line.toLowerCase().includes('total deposits') ||
            line.toLowerCase().includes('subtotal') ||
            line.toLowerCase().includes('summary') ||
            line.toLowerCase().includes('net calculation')) {
            continue;
        }

        // 4. Identify Transaction Lines: Must start with a Date (MM/DD)
        // Regex: Start of line, 1-2 digits, slash, 1-2 digits
        const dateMatch = line.match(/^(\d{1,2}\/\d{1,2})/);
        if (!dateMatch) continue;

        const date = dateMatch[1];
        const rawLine = line.substring(date.length).trim();
        // rawLine is now "Description... Amount Balance?"

        // 5. Extract Amounts (Right-to-Left Strategy)
        // Look for currency patterns
        const amountRegex = /(-?\$?[\d,]+\.\d{2})/g;
        const amounts = [...rawLine.matchAll(amountRegex)].map(m => m[0]);

        if (amounts.length === 0) continue;

        let amountStr = '';
        let description = '';

        // LOGIC:
        // - If 1 amount: It's the transaction amount.
        // - If 2+ amounts: The LAST is Balance. The SECOND-TO-LAST is Amount.
        if (amounts.length >= 2) {
            amountStr = amounts[amounts.length - 2];

            // Description is everything before the Amount
            // Use lastIndexOf to find the specific occurrence of this amount string
            // We search backwards from the end to ensure we don't accidentally match a number in the description
            const lastAmountIndex = rawLine.lastIndexOf(amounts[amounts.length - 1]); // Position of Balance
            const targetIndex = rawLine.lastIndexOf(amountStr, lastAmountIndex - 1); // Position of Amount

            if (targetIndex !== -1) {
                description = rawLine.substring(0, targetIndex).trim();
            } else {
                description = rawLine; // Fallback
            }
        } else {
            amountStr = amounts[0];
            const idx = rawLine.lastIndexOf(amountStr);
            description = rawLine.substring(0, idx).trim();
        }

        let amount = parseFloat(amountStr.replace(/[$,]/g, ''));

        // 6. Categorization & Sign Logic
        let type: 'debit' | 'credit' = 'debit';
        const descLower = description.toLowerCase();

        const isIncome =
            /deposit/i.test(description) ||
            /transfer\s+from/i.test(description) ||
            /payment\s+from/i.test(description) ||
            /refund/i.test(description) ||
            /book\s+transfer\s+credit/i.test(description) ||
            (/credit/i.test(description) && !/credit\s+card/i.test(description));

        const isExpense =
            /transfer\s+to/i.test(description) ||
            /payment\s+to/i.test(description) ||
            /withdrawal/i.test(description);

        if (isIncome) {
            type = 'credit';
            amount = Math.abs(amount);
        } else if (isExpense) {
            type = 'debit';
            amount = -Math.abs(amount);
        } else {
            // Fallback
            if (amount < 0) {
                type = 'debit';
            } else {
                type = 'debit';
                amount = -Math.abs(amount);
            }
        }

        // Categories
        let category: Category = 'Uncategorized';

        if (/online\s+transfer/i.test(description) ||
            /payment\s+to\s+chase\s+card/i.test(description)) {
            category = 'Internal Transfer';
        }
        else if (/book\s+transfer\s+credit/i.test(description) ||
            /direct\s+deposit/i.test(description)) {
            category = 'Earnings';
        }
        else if (['kroger', 'whole foods', 'safeway', 'publix', 'trader joe', 'walmart', 'target', 'costco', 'he-b', 'wegmans', 'aldi', 'instacart', 'market', 'giant-eagle', 'groceries'].some(s => descLower.includes(s))) {
            category = 'Groceries';
        }
        else if (['starbucks', 'dunkin', 'mcdonald', 'burger', 'chipotle', 'eat', 'subway', 'dominospizza', 'doordash', 'ubereats', 'grubhub', 'coffee', 'cafe', 'bistro', 'grill', 'pizza', 'dining', 'entrop',].some(s => descLower.includes(s))) {
            category = 'Food';
        }
        else if (['uber', 'lyft', 'chevron', 'shell', 'bp ', 'exxon', 'Ride', 'mobil', 'texaco', 'wawa', 'parking', 'garage', 'amtrak', 'mta ', 'clipper'].some(s => descLower.includes(s))) {
            category = 'Transport';
        }

        // DEDUPLICATION CHECK
        // Normalize description to handle whitespace variations (shadow text often differs by spaces)
        // e.g. "Starbucks" vs "S tarbucks" vs "Starbucks "
        const normalizedDesc = description.replace(/\s+/g, '').toLowerCase();
        const uniqueKey = `${date}|${normalizedDesc}|${amount.toFixed(2)}|${type}`;

        if (seenTransactions.has(uniqueKey)) {
            continue;
        }
        seenTransactions.add(uniqueKey);

        transactions.push({
            id: uuidv4(),
            date,
            description: description || 'Unknown',
            amount,
            category,
            type
        });
    }

    return transactions;
};
