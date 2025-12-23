import { GoogleGenerativeAI } from "@google/generative-ai";
import type { Transaction, Category } from "../types";

// Rate limiting and batching constants
const BATCH_SIZE = 50;
const DELAY_BETWEEN_BATCHES_MS = 1000;

const VALID_CATEGORIES = [
    'Rent+Util',
    'Food',
    'Transport',
    'Entertainment',
    'Shopping',
    'Credit Card Payment',
    'Tuition',
    'Earnings',
    'Credited Amount',
    'Groceries',
    'Internal Transfer',
    'Uncategorized'
];

export class AICategorizer {
    private genAI: GoogleGenerativeAI;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private model: any;

    constructor(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: "gemini-3-flash" });
    }

    async categorizeTransactions(transactions: Transaction[]): Promise<Transaction[]> {
        const uncategorized = transactions.filter(t => t.category === 'Uncategorized');
        const categorized = transactions.filter(t => t.category !== 'Uncategorized');

        // Process in batches
        for (let i = 0; i < uncategorized.length; i += BATCH_SIZE) {
            const batch = uncategorized.slice(i, i + BATCH_SIZE);
            try {
                const categorizedBatch = await this.processBatch(batch);
                categorized.push(...categorizedBatch);
            } catch (error) {
                console.error(`Error processing batch ${i}:`, error);
                // Fallback: keep original uncategorized stateß
                categorized.push(...batch);
            }

            // Delay to respect rate limits if there are more batches
            if (i + BATCH_SIZE < uncategorized.length) {
                await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES_MS));
            }
        }

        return categorized.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }

    private async processBatch(batch: Transaction[]): Promise<Transaction[]> {
        const prompt = `
      You are an expert financial assistant. Categorize the following transactions into these exact categories: 
      [${VALID_CATEGORIES.join(', ')}].
      
      Specific Rules:
      1. "Internal Transfer": ONLY for transfers between user's own accounts (e.g. "Online Transfer", "Transfer to... ending in", "Payment to Chase Card").
      2. "Credited Amount" or "Earnings": distinct from "Internal Transfer". "Book Transfer Credit" or specific bank transfers (e.g. "Icici Bank") are usually INFLOWS/EARNINGS, not internal transfers.
      3. "Groceries": Supermarkets (Kroger, Whole Foods, SafeWay, Trader Joe's).
      4. "Food": Restaurants, cafes, fast food.
      5. "Credit Card Payment": Payments to credit cards (often internal, but distinct category).
      6. "Rent+Util": Rent, electric, water, internet.
      7. Return JSON array of objects with "id" and "category".
      7. Do not explain. Just JSON.
      8. If unsure, use "Uncategorized".
      
      Transactions:
      ${JSON.stringify(batch.map(t => ({ id: t.id, description: t.description, amount: t.amount })))}
    `;

        const result = await this.model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Clean up markdown code blocks if present
        const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();

        try {
            const mappings: { id: string; category: string }[] = JSON.parse(jsonStr);

            // Merge results back
            return batch.map(tx => {
                const match = mappings.find(m => m.id === tx.id);
                if (match && VALID_CATEGORIES.includes(match.category)) {
                    return { ...tx, category: match.category as Category };
                }
                return tx;
            });
        } catch (e) {
            console.error("Failed to parse AI response", e);
            return batch;
        }
    }
}
