import React, { useRef, useState } from 'react';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

interface FileDropzoneProps {
    onFileUpload: (file: File) => Promise<void>;
    isProcessing: boolean;
    label?: string;
    isCompleted?: boolean;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({ onFileUpload, isProcessing, label = "Upload Statement", isCompleted = false }) => {
    const [isDragOver, setIsDragOver] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
    };

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            await onFileUpload(e.dataTransfer.files[0]);
        }
    };

    const handleClick = () => {
        inputRef.current?.click();
    };

    const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            await onFileUpload(e.target.files[0]);
        }
    };

    return (
        <div
            onClick={handleClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={twMerge(
                'group relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 cursor-pointer flex flex-col items-center justify-center gap-4 text-center hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1',
                isDragOver ? 'border-indigo-500 bg-indigo-50/50 scale-[1.02]'
                    : isCompleted ? 'border-emerald-200 bg-emerald-50/30' : 'border-slate-200 hover:border-indigo-400 bg-white/60 backdrop-blur-sm',
                isProcessing && 'pointer-events-none opacity-70 cursor-wait'
            )}
        >
            <input
                type="file"
                ref={inputRef}
                onChange={handleInputChange}
                accept=".pdf"
                className="hidden"
            />

            <div className={`p-4 rounded-full shadow-sm transition-all duration-300 ${isCompleted ? 'bg-emerald-100' : isDragOver ? 'bg-indigo-100' : 'bg-white group-hover:bg-indigo-50'}`}>
                {isProcessing ? (
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                ) : isCompleted ? (
                    <FileText className="w-8 h-8 text-emerald-600" />
                ) : (
                    <Upload className={`w-8 h-8 text-slate-400 group-hover:text-indigo-600 transition-colors duration-300 ${isDragOver ? 'text-indigo-600' : ''}`} />
                )}
            </div>

            <div className="space-y-1">
                <h3 className={twMerge("text-lg font-semibold transition-colors", isCompleted ? "text-emerald-700" : "text-slate-900 group-hover:text-indigo-700")}>
                    {isProcessing ? 'Processing...' : isCompleted ? 'Uploaded' : label}
                </h3>
                {!isCompleted && !isProcessing && (
                    <p className="text-slate-500 text-sm">
                        Drag PDF here or click
                    </p>
                )}
            </div>

            {isCompleted && (
                <div className="absolute top-4 right-4 text-emerald-500 animate-in fade-in zoom-in duration-300">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                </div>
            )}
        </div>
    );
};
