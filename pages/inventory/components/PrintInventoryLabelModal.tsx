
import React, { useMemo, useState } from 'react';
import { InventoryItem, InventoryItemVariant } from '../../../types';
import { useSettings } from '../../../contexts/AppContext';

interface PrintInventoryLabelModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: InventoryItem;
}

const PrintInventoryLabelModal: React.FC<PrintInventoryLabelModalProps> = ({ isOpen, onClose, item }) => {
    const { studioInfo } = useSettings();
    const [selectedVariantId, setSelectedVariantId] = useState<string>(item.variants.length > 0 ? item.variants[0].id : item.id);

    const activeVariants = useMemo(() => item.variants.filter(v => v.status !== 'Loại bỏ'), [item.variants]);

    const qrCodeUrl = useMemo(() => {
        const appUrl = window.location.origin;
        // USE SELECTED VARIANT ID FOR UNIQUE QR
        const targetUrl = `${appUrl}/?item_code=${selectedVariantId}`;
        // Generate QR Code pointing to the public view URL with specific ID
        return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(targetUrl)}`;
    }, [selectedVariantId]);
    
    // Find current selected variant object for display
    const currentVariant = useMemo(() => item.variants.find(v => v.id === selectedVariantId), [item.variants, selectedVariantId]);

    if (!isOpen) return null;

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                <head>
                    <title>In Tem Sản Phẩm - ${selectedVariantId}</title>
                    <style>
                        body { 
                            font-family: 'Arial', sans-serif; 
                            margin: 0; 
                            padding: 20px; 
                            display: flex; 
                            justify-content: center; 
                            align-items: center; 
                            height: 100vh;
                        }
                        .label-container {
                            width: 8cm;
                            height: 5cm;
                            border: 2px solid black;
                            padding: 10px;
                            box-sizing: border-box;
                            display: flex;
                            flex-direction: row;
                            justify-content: space-between;
                            align-items: center;
                        }
                        .info {
                            flex: 1;
                            padding-right: 10px;
                            display: flex;
                            flex-direction: column;
                            justify-content: center;
                        }
                        .studio-name {
                            font-size: 10px;
                            font-weight: bold;
                            text-transform: uppercase;
                            border-bottom: 1px solid #000;
                            padding-bottom: 2px;
                            margin-bottom: 5px;
                        }
                        .sku {
                            font-size: 16px;
                            font-weight: 900;
                            margin: 0 0 5px 0;
                            text-transform: uppercase;
                        }
                        .name {
                            font-size: 12px;
                            margin: 0 0 5px 0;
                            line-height: 1.2;
                            max-height: 2.4em;
                            overflow: hidden;
                        }
                        .meta {
                            font-size: 10px;
                            color: #333;
                        }
                        .qr-code {
                            width: 100px;
                            height: 100px;
                        }
                        @media print {
                            body { margin: 0; padding: 0; display: block; }
                            .label-container { page-break-inside: avoid; margin: 0; }
                            /* Hide close button in print view if we add one */
                            .no-print { display: none; }
                        }
                    </style>
                </head>
                <body>
                    <div class="label-container">
                        <div class="info">
                            <div class="studio-name">${studioInfo.name}</div>
                            <h3 class="sku">${selectedVariantId}</h3>
                            <p class="name">${item.name}</p>
                            <p class="meta">Size: ${currentVariant?.size || 'FS'}</p>
                            <p class="meta">Màu: ${item.details.color || '---'}</p>
                        </div>
                        <img src="${qrCodeUrl}" class="qr-code" />
                    </div>
                    <div class="no-print" style="position: absolute; top: 10px; right: 10px;">
                        <button onclick="window.close()" style="padding: 10px 20px; cursor: pointer;">Đóng cửa sổ</button>
                    </div>
                    <script>
                        // Wait for images to load
                        window.onload = function() { 
                            // Slight delay to ensure rendering
                            setTimeout(function() {
                                window.print();
                                // Optional: Auto close after print dialog closes
                                // window.close(); 
                            }, 500);
                        }
                    </script>
                </body>
                </html>
            `);
            printWindow.document.close();
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">In Tem Mã QR (Unique)</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-gray-400">&times;</button>
                </div>
                
                <div className="flex flex-col items-center space-y-6">
                    {activeVariants.length > 1 && (
                        <div className="w-full">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Chọn phiên bản để in:</label>
                            <select 
                                value={selectedVariantId} 
                                onChange={(e) => setSelectedVariantId(e.target.value)}
                                className="block w-full p-2 border rounded-md text-sm bg-gray-50 dark:bg-gray-700 dark:border-gray-600 dark:text-white font-mono"
                            >
                                {activeVariants.map(v => (
                                    <option key={v.id} value={v.id}>
                                        {v.id} (Size: {v.size || 'FS'})
                                    </option>
                                ))}
                            </select>
                            <p className="text-xs text-blue-500 mt-1 italic">* Mỗi sản phẩm vật lý có mã ID riêng biệt.</p>
                        </div>
                    )}

                    {/* Preview Area */}
                    <div className="border-2 border-black p-4 w-[320px] h-[200px] flex items-center justify-between bg-white text-black">
                        <div className="flex-1 pr-2 flex flex-col justify-center h-full">
                            <div className="text-[10px] font-bold uppercase border-b border-black pb-1 mb-1">{studioInfo.name}</div>
                            <h3 className="text-sm font-black m-0 uppercase break-all leading-tight">{selectedVariantId}</h3>
                            <p className="text-xs mt-1 line-clamp-2 leading-tight">{item.name}</p>
                            <p className="text-[10px] mt-1">Size: {currentVariant?.size || 'FS'}</p>
                            <p className="text-[10px] mt-1">Màu: {item.details.color || '---'}</p>
                        </div>
                        <img src={qrCodeUrl} alt="QR Code" className="w-24 h-24" />
                    </div>
                    
                    <p className="text-sm text-gray-500 text-center">
                        Mã QR này là <strong>duy nhất</strong> cho sản phẩm này. Quét để xem lịch sử và trạng thái riêng biệt.
                    </p>

                    <div className="flex gap-3 w-full">
                        <button onClick={onClose} className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-medium transition-colors">
                            Đóng
                        </button>
                        <button onClick={handlePrint} className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-md transition-colors flex items-center justify-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                            In Tem Ngay
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrintInventoryLabelModal;
