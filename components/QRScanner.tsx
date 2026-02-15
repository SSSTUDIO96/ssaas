
import React, { useState, useEffect, useRef } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';

interface QRScannerProps {
    isOpen: boolean;
    onClose: () => void;
    onScan: (code: string) => void;
    title?: string;
}

// Icon QR Scan
const QrFrameIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM16.5 13.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM13.5 16.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75ZM19.5 16.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM16.5 19.5h.75v.75h-.75v-.75Z" />
    </svg>
);

const QRScanner: React.FC<QRScannerProps> = ({ isOpen, onClose, onScan, title = "Quét mã QR sản phẩm" }) => {
    const [manualCode, setManualCode] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-focus input for barcode scanners (they act as keyboard)
    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (manualCode.trim()) {
            // Extract item code if it's a full URL
            let code = manualCode.trim();
            if (code.includes('item_code=')) {
                const url = new URL(code);
                const extracted = url.searchParams.get('item_code');
                if (extracted) code = extracted;
            }
            onScan(code);
            setManualCode(''); // Clear after scan to ready for next
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-[200] flex justify-center items-center p-4 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div className="bg-app-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative" onClick={e => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 text-white z-10 hover:text-gray-300">
                    <XMarkIcon className="h-6 w-6" />
                </button>

                <div className="bg-gray-900 p-8 flex flex-col items-center justify-center relative h-64">
                    {/* Simulated Camera View */}
                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1550751827-4bd374c3f58b')] bg-cover opacity-20"></div>
                    <div className="w-48 h-48 border-2 border-white/50 rounded-lg relative flex items-center justify-center">
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-500 -mt-0.5 -ml-0.5"></div>
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-500 -mt-0.5 -mr-0.5"></div>
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-500 -mb-0.5 -ml-0.5"></div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-500 -mb-0.5 -mr-0.5"></div>
                        
                        <div className="w-full h-0.5 bg-red-500/80 shadow-[0_0_4px_rgba(255,0,0,0.8)] animate-scan-line"></div>
                    </div>
                    <p className="text-white/80 text-xs mt-4 font-mono z-10 bg-black/50 px-2 py-1 rounded">Đang chờ tín hiệu Camera...</p>
                </div>

                <div className="p-6">
                    <h3 className="text-lg font-bold text-app-primary mb-2 flex items-center gap-2">
                        <QrFrameIcon className="h-6 w-6 text-blue-600"/>
                        {title}
                    </h3>
                    <p className="text-sm text-app-secondary mb-4">
                        Sử dụng máy quét mã vạch hoặc nhập mã thủ công bên dưới.
                    </p>

                    <form onSubmit={handleSubmit} className="flex gap-2">
                        <input 
                            ref={inputRef}
                            type="text" 
                            value={manualCode}
                            onChange={e => setManualCode(e.target.value)}
                            className="flex-grow p-3 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none text-app-primary font-mono font-bold"
                            placeholder="Nhập mã SKU (VD: VCSS01)"
                            autoFocus
                        />
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors">
                            Xử lý
                        </button>
                    </form>
                    <p className="text-[10px] text-gray-400 mt-2 italic">* Mẹo: Nếu dùng máy quét, chỉ cần bấm cò, hệ thống sẽ tự nhập và Enter.</p>
                </div>
            </div>
            <style>{`
                @keyframes scan-line {
                    0% { transform: translateY(-90px); }
                    50% { transform: translateY(90px); }
                    100% { transform: translateY(-90px); }
                }
                .animate-scan-line {
                    animation: scan-line 2s linear infinite;
                }
            `}</style>
        </div>
    );
};

export default QRScanner;
