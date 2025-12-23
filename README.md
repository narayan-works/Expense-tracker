# Local Expense Tracker (React + Gemini AI)

This project is a local-first expense tracker that parses bank statements in the browser and uses LLMs (Google Gemini) to categorize transactions.

It currently features a **custom parser for Chase Bank PDF statements**, but the architecture is designed so that the parsing logic can be swapped out for any other bank or file format (CSV, OFX, etc.) while keeping the core UI and AI categorization flow intact.

## 🏗 Architecture

The project consists of three main moving parts:

### 1. Data Ingestion (Specific to your Use Case)
*   **Location**: `src/utils/pdfParser.ts`
*   **Current State**: Hardcoded for **Chase Bank** PDF layouts.
*   **How it works**: It uses `pdfjs-dist` to read the PDF, reconstructs text lines based on Y-coordinates, and extracts dates, descriptions, and amounts using Regex.
*   **Adapting it**: This is the file you must rewrite if you use a different bank. You just need to return an array of `Transaction` objects:
    ```typescript
    interface Transaction {
        id: string;
        date: string;
        description: string;
        amount: number;
        category: Category; // Default to 'Uncategorized'
        type: 'debit' | 'credit';
    }
    ```

### 2. AI Categorization (Generic / Replaceable)
*   **Location**: `src/utils/aiCategorizer.ts`
*   **Current State**: Uses Google's **Gemini Flash** model via the official SDK.
*   **How it works**: It sends batches of transaction descriptions to the API with a system prompt defining valid categories.
*   **Adapting it**:
    *   **Categories**: Modify `CATEGORIES` in `src/constants.ts` to match your personal budget buckets.
    *   **Model**: You can swap the Google SDK for an OpenAI or Anthropic client here. The inputs (list of strings) and outputs (list of categories) remain the same.

### 3. The Frontend (Generic)
*   **Location**: `src/components/*`, `src/App.tsx`
*   **Current State**: React 19 + Vite + Tailwind CSS.
*   **Functionality**:
    *   **Upload Step**: Accepts files.
    *   **Review Step**: Allows manual overrides of AI categories.
    *   **Visualizations**: `Summary.tsx` and `ConsolidatedTable.tsx` render charts and tables based on the standard `Transaction` type.
*   **Adapting it**: Most components are agnostic to the source of the data. `ReviewPanel` and dashboards will work as long as your key matches usage.

## 🔒 Privacy Note

This is a strict **Local-First** application.
- **PDF Parsing**: Happens entirely in the browser (Main thread + Web Worker). The PDF file is **never** uploaded anywhere.
- **AI Analysis**: Only the *description* and *amount* strings are sent to the AI provider. No account numbers, addresses, or raw PDF files are transmitted.

## ⚙️ Configuration

The project is designed to be easily customizable. Check `src/constants.ts` to configure:

*   **`APP_CONFIG`**:
    *   `TITLE`: Change the name of the application (e.g. "My Family Budget").
    *   `GEMINI_MODEL`: Choose which Google Gemini model to use (default: `gemini-1.5-flash`).
*   **`CATEGORIES`**:
    *   Edit this array to define the exact categories you want the AI to sort your transactions into.

## 🛠 Setup & Development

### Prerequisites
- Node.js (v18+)
- A Google Gemini API Key (free tier is sufficient).

### Installation

```bash
git clone https://github.com/narayan-works/Expense-tracker.git
npm install
```

### Running Locally

```bash
npm run dev
```

1.  Open the app.
2.  Click the **Settings** icon.
3.  Paste your Gemini API Key (stored in `localStorage`).
4.  Drop a Chase PDF (or your custom data source) to test.

## 🤝 License

MIT. Feel free to fork and build your own parsers!
