
import React, { useState, useRef, useLayoutEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Contract, StudioInfo } from '../../../../types';
import PrintableHandover from './PrintableHandover';
import { PrinterIcon, XMarkIcon, ArrowDownTrayIcon, CalendarDaysIcon } from '../shared/Icons';

interface HandoverPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    contract: Contract;
    studioInfo: StudioInfo;
    selectedDate: string | null; // This might be passed from parent, or we manage it here if null
}

const HandoverPreviewModal: React.FC<HandoverPreviewModalProps> = ({ isOpen, onClose, contract, studioInfo, selectedDate: initialDate }) => {
    const [scale, setScale] = useState(1);
    const [isDownloading, setIsDownloading] = useState(false);
    
    // Extract available dates from contract to populate dropdown
    const availableDates = useMemo(() => {
        const dates = new Set<string>();
        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        
        if (mainItem) {
            // Costumes Pickup Dates
            if (mainItem.studioWeddingDetails?.engagementDay.pickupDate) {
                dates.add(mainItem.studioWeddingDetails.engagementDay.pickupDate);
            }
            if (mainItem.studioWeddingDetails?.weddingDay.pickupDate) {
                dates.add(mainItem.studioWeddingDetails.weddingDay.pickupDate);
            }
            // Product Return Date
            if (mainItem.productHandoverInfo?.printedProductInfo.returnDate) {
                dates.add(mainItem.productHandoverInfo.printedProductInfo.returnDate);
            }
        }
        return Array.from(dates).sort();
    }, [contract]);

    // Local state for selected date, default to the first available date or the passed prop
    const [currentSelectedDate, setCurrentSelectedDate] = useState<string>(
        initialDate || (availableDates.length > 0 ? availableDates[0] : '')
    );

    const containerRef = useRef<HTMLDivElement>(null);
    const paperNaturalWidth = useRef<number>(0);
    const printRoot = document.getElementById('print-root');

    useLayoutEffect(() => {
        if (!isOpen) return;

        const calculateScale = () => {
            if (containerRef.current) {
                const containerWidth = containerRef.current.clientWidth;

                if (paperNaturalWidth.current === 0) {
                    const tempPaper = document.createElement('div');
                    tempPaper.style.width = '21cm';
                    tempPaper.style.position = 'absolute';
                    tempPaper.style.left = '-9999px';
                    tempPaper.style.visibility = 'hidden';
                    document.body.appendChild(tempPaper);
                    paperNaturalWidth.current = tempPaper.offsetWidth;
                    document.body.removeChild(tempPaper);
                }

                const paperWidth = paperNaturalWidth.current;
                if (paperWidth > 0 && containerWidth > 0) {
                    const newScale = (containerWidth - 32) / paperWidth; // -32 for padding
                    setScale(Math.min(1, newScale));
                }
            }
        };

        calculateScale();
        window.addEventListener('resize', calculateScale);
        return () => window.removeEventListener('resize', calculateScale);
    }, [isOpen]);

    if (!isOpen || !printRoot) {
        return null;
    }
    
    const handlePrint = () => {
        window.print();
    };
    
    const handleDownloadImage = () => {
        const sourceElement = document.getElementById('printable-handover-source-for-canvas');
        if (!sourceElement || !(window as any).html2canvas) {
            alert('Lỗi: không thể khởi tạo chức năng tải ảnh.');
            return;
        }

        setIsDownloading(true);

        (window as any).html2canvas(sourceElement, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            width: sourceElement.offsetWidth,
            height: sourceElement.offsetHeight,
        }).then((canvas: HTMLCanvasElement) => {
            const link = document.createElement('a');
            link.download = `bien-ban-ban-giao-${contract.id}-${currentSelectedDate}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            setIsDownloading(false);
        }).catch((err: any) => {
            console.error("Lỗi khi tạo ảnh:", err);
            alert("Đã có lỗi xảy ra trong quá trình tạo file ảnh.");
            setIsDownloading(false);
        });
    };

    const modalContent = (
        <div className="screen-only fixed inset-0 bg-gray-800 bg-opacity-90 z-[1200] flex flex-col items-center p-4">
            <div className="w-full max-w-4xl bg-app-card rounded-t-lg shadow-lg flex-shrink-0">
                    <div className="p-4 border-b border-app">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                        <h3 className="text-lg font-bold text-app-primary">Xem trước Biên bản Bàn giao</h3>
                        
                        {/* Date Selector */}
                        <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 p-1.5 rounded-lg border border-gray-200 dark:border-gray-600">
                            <CalendarDaysIcon className="h-5 w-5 text-gray-500" />
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Chọn ngày in:</span>
                            <select 
                                value={currentSelectedDate} 
                                onChange={(e) => setCurrentSelectedDate(e.target.value)}
                                className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 text-sm text-app-primary focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                                {availableDates.length > 0 ? (
                                    availableDates.map(date => (
                                        <option key={date} value={date}>{new Date(date).toLocaleDateString('vi-VN')}</option>
                                    ))
                                ) : (
                                    <option value="">Chưa có lịch bàn giao</option>
                                )}
                            </select>
                        </div>

                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleDownloadImage}
                                disabled={isDownloading || !currentSelectedDate}
                                className="flex items-center gap-2 px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-wait"
                            >
                                {isDownloading ? (
                                    <>
                                        <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                        <span>Đang tạo ảnh...</span>
                                    </>
                                ) : (
                                    <>
                                        <ArrowDownTrayIcon className="h-5 w-5" />
                                        <span>Tải ảnh (PNG)</span>
                                    </>
                                )}
                            </button>
                            <button
                                onClick={handlePrint}
                                disabled={!currentSelectedDate}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors text-sm font-medium disabled:opacity-50"
                            >
                                <PrinterIcon className="h-5 w-5" />
                                <span>In biên bản (PDF)</span>
                            </button>
                            <button onClick={onClose} className="text-app-secondary hover:text-app-primary">
                                <XMarkIcon className="h-6 w-6" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div ref={containerRef} className="w-full max-w-4xl flex-grow overflow-y-auto py-4 bg-gray-500">
                <div
                    className="mx-auto transition-transform duration-200"
                    style={{
                        width: '21cm',
                        height: '29.7cm',
                        transform: `scale(${scale})`,
                        transformOrigin: 'top center',
                    }}
                >
                    <div className="bg-white shadow-2xl mx-auto h-full">
                        <PrintableHandover contract={contract} studioInfo={studioInfo} selectedDate={currentSelectedDate} />
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {ReactDOM.createPortal(
                <PrintableHandover contract={contract} studioInfo={studioInfo} selectedDate={currentSelectedDate} />,
                printRoot
            )}

            <div style={{ position: 'absolute', left: '-9999px', top: 0, width: '21cm', height: '29.7cm' }} aria-hidden="true">
                <div id="printable-handover-source-for-canvas" style={{ width: '100%', height: '100%' }}>
                     <PrintableHandover contract={contract} studioInfo={studioInfo} selectedDate={currentSelectedDate} />
                </div>
            </div>

            {ReactDOM.createPortal(modalContent, document.body)}
        </>
    );
};

export default HandoverPreviewModal;
