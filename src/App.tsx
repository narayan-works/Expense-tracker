import { useState, useEffect } from 'react';
import { FileDropzone } from './components/FileDropzone';
import { TransactionTable } from './components/TransactionTable';
import { Summary } from './components/Summary';
import { ReviewPanel } from './components/ReviewPanel';
import { ConsolidatedTable } from './components/ConsolidatedTable';
import { parseChasePDF } from './utils/pdfParser';
import { AICategorizer } from './utils/aiCategorizer';
import type { Transaction, Category } from './types';
import { LayoutDashboard, Settings, Key, Wand2, ArrowRight } from 'lucide-react';

import { APP_CONFIG } from './constants';

type WorkflowStep = 'UPLOAD' | 'REVIEW' | 'RESULT';

function App() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [workflowStep, setWorkflowStep] = useState<WorkflowStep>('UPLOAD');

    // Upload State
    const [isCheckingUploaded, setIsCheckingUploaded] = useState(false);
    const [isSavingsUploaded, setIsSavingsUploaded] = useState(false);

    const [isProcessing, setIsProcessing] = useState(false);
    const [isCategorizing, setIsCategorizing] = useState(false);
    const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
    const [showSettings, setShowSettings] = useState(!localStorage.getItem('gemini_api_key'));

    useEffect(() => {
        localStorage.setItem('gemini_api_key', apiKey);
    }, [apiKey]);

    const handleFileUpload = async (file: File, type: 'checking' | 'savings') => {
        try {
            setIsProcessing(true);
            await new Promise(resolve => setTimeout(resolve, 800)); // UX delay

            const parsedTransactions = await parseChasePDF(file);

            setTransactions(prev => {
                const existingKeys = new Set(prev.map(t => {
                    const normalizedDesc = t.description.replace(/\s+/g, '').toLowerCase();
                    return `${t.date}|${normalizedDesc}|${Math.abs(t.amount).toFixed(2)}|${t.type}`;
                }));

                const newUnique = parsedTransactions.filter(t => {
                    const normalizedDesc = t.description.replace(/\s+/g, '').toLowerCase();
                    const key = `${t.date}|${normalizedDesc}|${Math.abs(t.amount).toFixed(2)}|${t.type}`;
                    return !existingKeys.has(key);
                });

                return [...prev, ...newUnique];
            });

            if (type === 'checking') setIsCheckingUploaded(true);
            if (type === 'savings') setIsSavingsUploaded(true);

        } catch (error) {
            console.error('Failed to parse PDF', error);
            alert('Failed to parse the PDF. Make sure it is a valid Chase statement.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleAnalyze = async () => {
        if (!apiKey) {
            setShowSettings(true);
            return;
        }

        setIsCategorizing(true);
        try {
            const categorizer = new AICategorizer(apiKey);

            // Allow state update to settle if needed, but we use current 'transactions'
            // We need to categorize ALL uncategorized ones now
            // EXCEPTION: Skip "Zelle" transactions so they remain Uncategorized for manual review (User Request)
            const uncategorized = transactions.filter(t =>
                t.category === 'Uncategorized' &&
                !t.description.toLowerCase().includes('zelle')
            );

            if (uncategorized.length > 0) {
                const processed = await categorizer.categorizeTransactions(uncategorized);

                // Merge back:
                // We need to update the main list with the processed ones
                // Note: categorizer returns ONLY the processed list in current implementation? 
                // Let's check aiCategorizer... 
                // Wait, `categorizeTransactions` in my aiCategorizer implementation returns a NEW list of matched items mixed with processed?
                // Looking at previous `aiCategorizer.ts`:
                // It returns `categorized` (which was initialized with ALREADY categorized) + `categorizedBatch` (newly processed). 
                // So it returns the FULL list but only categorized ones?
                // actually lines 31-32: 
                // const categorized = transactions.filter(t => t.category !== 'Uncategorized');
                // ... push ...
                // return categorized...
                // So yes, it returns the full list effectively if we passed the full list?
                // But here I'm passing ONLY `uncategorized`.
                // So it will return ONLY the processed `uncategorized` ones + any that were already valid in that subset (none).

                // So I need to merge `processed` back into `transactions`

                setTransactions(prev => {
                    const processedMap = new Map(processed.map(t => [t.id, t]));
                    return prev.map(t => processedMap.get(t.id) || t);
                });
            }

            setWorkflowStep('REVIEW');

        } catch (e) {
            console.error("AI Categorization failed", e);
            alert("AI Categorization failed. Check your API Key.");
        } finally {
            setIsCategorizing(false);
        }
    };

    const handleCategoryChange = (id: string, newCategory: Category) => {
        setTransactions(prev => prev.map(tx =>
            tx.id === id ? { ...tx, category: newCategory } : tx
        ));
    };

    const handleApprove = () => {
        setWorkflowStep('RESULT');
    };

    const handleReset = () => {
        if (confirm("Start over? This will clear all data.")) {
            setTransactions([]);
            setIsCheckingUploaded(false);
            setIsSavingsUploaded(false);
            setWorkflowStep('UPLOAD');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
            {/* Header */}
            <header className="bg-white/80 backdrop-blur-md border-b border-indigo-100 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-lg shadow-indigo-500/20">
                            <LayoutDashboard className="w-5 h-5" />
                        </div>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                            {APP_CONFIG.TITLE}
                        </h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <button onClick={() => setShowSettings(!showSettings)} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
                            <Settings className="w-5 h-5" />
                        </button>
                        {transactions.length > 0 && (
                            <button onClick={handleReset} className="text-sm font-medium text-slate-500 hover:text-rose-600 transition-colors">
                                Start Over
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Settings */}
            {showSettings && (
                <div className="bg-indigo-50/50 border-b border-indigo-100 backdrop-blur-sm animate-in slide-in-from-top-2 duration-300">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                        <div className="bg-white rounded-2xl p-2 shadow-sm border border-indigo-100 max-w-2xl mx-auto flex flex-col sm:flex-row items-center gap-2">
                            <div className="flex items-center gap-2 px-4 py-2 text-indigo-700 bg-indigo-50 rounded-xl whitespace-nowrap">
                                <Key className="w-4 h-4" />
                                <span className="text-sm font-semibold">Gemini API Key</span>
                            </div>
                            <input
                                type="password"
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder="Paste API Key..."
                                className="flex-1 w-full bg-transparent border-0 px-4 py-2 text-sm focus:ring-0"
                            />
                            <button onClick={() => setShowSettings(false)} className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">Done</button>
                        </div>
                    </div>
                </div>
            )}

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

                {/* Visual Stepper */}
                <div className="flex items-center justify-center gap-4 mb-12 text-sm font-medium text-slate-400">
                    <div className={`flex items-center gap-2 ${workflowStep === 'UPLOAD' ? 'text-indigo-600' : 'text-slate-600'}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${workflowStep === 'UPLOAD' || isCheckingUploaded || isSavingsUploaded ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-300'}`}>1</div>
                        Upload
                    </div>
                    <div className="w-12 h-px bg-slate-200" />
                    <div className={`flex items-center gap-2 ${workflowStep === 'REVIEW' ? 'text-indigo-600' : workflowStep === 'RESULT' ? 'text-slate-600' : 'text-slate-300'}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${workflowStep === 'REVIEW' ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : workflowStep === 'RESULT' ? 'border-indigo-600 text-indigo-600' : 'border-slate-200'}`}>2</div>
                        Review
                    </div>
                    <div className="w-12 h-px bg-slate-200" />
                    <div className={`flex items-center gap-2 ${workflowStep === 'RESULT' ? 'text-indigo-600' : 'text-slate-300'}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${workflowStep === 'RESULT' ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-slate-200'}`}>3</div>
                        Result
                    </div>
                </div>

                {/* STEP 1: UPLOAD */}
                {workflowStep === 'UPLOAD' && (
                    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
                        <div className="grid md:grid-cols-2 gap-6">
                            <FileDropzone
                                label="Checking Account"
                                onFileUpload={(f) => handleFileUpload(f, 'checking')}
                                isProcessing={isProcessing}
                                isCompleted={isCheckingUploaded}
                            />
                            <FileDropzone
                                label="Savings Account"
                                onFileUpload={(f) => handleFileUpload(f, 'savings')}
                                isProcessing={isProcessing}
                                isCompleted={isSavingsUploaded}
                            />
                        </div>

                        <div className="flex justify-center pt-8">
                            <button
                                onClick={handleAnalyze}
                                disabled={(!isCheckingUploaded && !isSavingsUploaded) || isProcessing || isCategorizing}
                                className="group relative flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:shadow-none"
                            >
                                {isCategorizing ? (
                                    <>
                                        <Wand2 className="w-6 h-6 animate-spin" />
                                        Analyzing Expenses...
                                    </>
                                ) : (
                                    <>
                                        <Wand2 className="w-6 h-6" />
                                        Analyze Statements
                                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* STEP 2: REVIEW */}
                {workflowStep === 'REVIEW' && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-slate-800">Review Anomalies</h2>
                            <p className="text-slate-500">Please categorize any unknown transactions</p>
                        </div>
                        <ReviewPanel
                            transactions={transactions.filter(t => t.category === 'Uncategorized')}
                            onCategoryChange={handleCategoryChange}
                            onExampleApprove={handleApprove}
                        />
                    </div>
                )}

                {/* STEP 3: RESULT */}
                {workflowStep === 'RESULT' && (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <div className="max-w-4xl mx-auto">
                            <ConsolidatedTable transactions={transactions} />
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 mb-6">Detailed Dashboard</h2>
                            <Summary transactions={transactions} />
                            <div className="mt-8">
                                <TransactionTable transactions={transactions} onCategoryChange={handleCategoryChange} />
                            </div>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}

export default App;
