
import React, { useState, useRef, useLayoutEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Contract, StudioInfo, ComboPackage } from '../../../../types';
import PrintableContract from './PrintableContract';
import { PrinterIcon, XMarkIcon, ArrowDownTrayIcon, CloudArrowUpIcon } from '../shared/Icons';
import { googleDriveService } from '../../../../services/googleDriveService';
import { useSettings } from '../../../../contexts/AppContext';

interface PrintPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    contract: Contract;
    studioInfo: StudioInfo;
}

const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({ isOpen, onClose, contract, studioInfo }) => {
    const { driveSettings } = useSettings();
    const [scale, setScale] = useState(1);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isSavingToDrive, setIsSavingToDrive] = useState(false);
    const [driveUploadStatus, setDriveUploadStatus] = useState<{ success: boolean; message: string } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const paperNaturalWidth = useRef<number>(0);
    const printRoot = document.getElementById('print-root');

    // --- LOGIC KIỂM TRA GÓI CƯỚI STUDIO ---
    const isWedding = useMemo(() => {
        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        const category = (mainItem?.item as ComboPackage)?.category;
        return category === 'Cưới Studio';
    }, [contract]);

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
        // Lấy nội dung HTML từ phần tử ẩn (đã được render sẵn cho việc tạo ảnh)
        const sourceElement = document.getElementById('printable-contract-source-for-canvas');
        if (!sourceElement) return;

        // Mở một cửa sổ mới
        const printWindow = window.open('', '_blank', 'width=900,height=800');
        if (printWindow) {
            // Viết nội dung HTML và CSS vào cửa sổ mới
            printWindow.document.write(`
                <html>
                <head>
                    <title>In Hợp Đồng - ${contract.id}</title>
                    <style>
                        /* Sao chép CSS cơ bản để hiển thị đúng khi in */
                        body { margin: 0; padding: 0; background-color: white; }
                        /* CSS từ PrintableContract sẽ được bao gồm trong sourceElement.innerHTML */
                        /* Thêm CSS reset để đảm bảo không có lề mặc định lạ */
                        @page { size: A4; margin: 0.8cm 1.5cm; }
                    </style>
                </head>
                <body>
                    ${sourceElement.innerHTML}
                    <script>
                        window.onload = function() {
                            // Đợi một chút để render hoàn tất rồi mới gọi lệnh in
                            setTimeout(function() {
                                window.print();
                            }, 500);
                        }
                    </script>
                </body>
                </html>
            `);
            printWindow.document.close();
            // Focus vào cửa sổ mới
            printWindow.focus();
        } else {
            alert('Trình duyệt đã chặn cửa sổ bật lên (Popup). Vui lòng cho phép trang web này mở cửa sổ mới để in.');
        }
    };

    const handleDownloadImage = () => {
        const sourceElement = document.getElementById('printable-contract-source-for-canvas');
        if (!sourceElement || !(window as any).html2canvas) {
            alert('Lỗi: không thể khởi tạo chức năng tải ảnh.');
            return;
        }

        setIsDownloading(true);

        (window as any).html2canvas(sourceElement, {
            scale: 2, // Higher scale for better quality
            useCORS: true,
            backgroundColor: '#ffffff',
        }).then((canvas: HTMLCanvasElement) => {
            const link = document.createElement('a');
            link.download = `hop-dong-${contract.id}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            setIsDownloading(false);
        }).catch((err: any) => {
            console.error("Lỗi khi tạo ảnh:", err);
            alert("Đã có lỗi xảy ra trong quá trình tạo file ảnh.");
            setIsDownloading(false);
        });
    };

    // Save contract PNG to Google Drive HD folder
    const handleSaveToDrive = async () => {
        const sourceElement = document.getElementById('printable-contract-source-for-canvas');
        if (!sourceElement || !(window as any).html2canvas) {
            alert('Lỗi: không thể khởi tạo chức năng tải ảnh.');
            return;
        }

        // Check Drive settings
        if (!driveSettings?.apiKey || !driveSettings?.rootFolderId) {
            alert('Chưa cấu hình Google Drive. Vui lòng cập nhật cài đặt Drive trong Settings.');
            return;
        }

        // Check for OAuth token (access token)
        const accessToken = driveSettings?.accessToken;
        if (!accessToken) {
            alert('Chưa đăng nhập Google Drive. Cần xác thực OAuth2 để tải file lên.');
            return;
        }

        setIsSavingToDrive(true);
        setDriveUploadStatus(null);

        try {
            // Capture PNG with html2canvas
            const canvas = await (window as any).html2canvas(sourceElement, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff',
            });

            // Get base64 data (remove prefix)
            const dataUrl = canvas.toDataURL('image/png');
            const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');

            // Upload to Drive
            const result = await googleDriveService.uploadContractImage(
                contract,
                base64Data,
                driveSettings.rootFolderId,
                driveSettings.apiKey,
                accessToken,
                contract.creationDate
            );

            if (result.success) {
                setDriveUploadStatus({
                    success: true,
                    message: `Đã lưu lên Drive: hop-dong-v${result.version}.png`
                });
            } else {
                setDriveUploadStatus({
                    success: false,
                    message: 'Không thể tải lên Google Drive. Vui lòng thử lại.'
                });
            }
        } catch (error) {
            console.error('Error saving to Drive:', error);
            setDriveUploadStatus({
                success: false,
                message: 'Đã xảy ra lỗi khi lưu file lên Drive.'
            });
        } finally {
            setIsSavingToDrive(false);
        }
    };

    const modalContent = (
        <div className="screen-only fixed inset-0 bg-gray-800 bg-opacity-90 z-[1200] flex flex-col items-center p-4">
            {/* Header */}
            <div className="w-full max-w-4xl bg-app-card rounded-t-lg shadow-lg flex-shrink-0">
                <div className="p-4 border-b border-app">
                    <div className="flex justify-between items-center">
                        <h3 className="text-lg font-bold text-app-primary">Xem trước Hợp đồng</h3>
                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleDownloadImage}
                                disabled={isDownloading}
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

                            {/* NÚT LƯU GOOGLE DRIVE */}
                            {driveSettings?.apiKey && driveSettings?.rootFolderId && (
                                <button
                                    onClick={handleSaveToDrive}
                                    disabled={isSavingToDrive}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-wait"
                                >
                                    {isSavingToDrive ? (
                                        <>
                                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                            <span>Đang lưu Drive...</span>
                                        </>
                                    ) : (
                                        <>
                                            <CloudArrowUpIcon className="h-5 w-5" />
                                            <span>Lưu Google Drive</span>
                                        </>
                                    )}
                                </button>
                            )}

                            {/* Drive upload status message */}
                            {driveUploadStatus && (
                                <span className={`text-sm font-medium ${driveUploadStatus.success ? 'text-green-600' : 'text-red-600'}`}>
                                    {driveUploadStatus.message}
                                </span>
                            )}

                            {/* NÚT IN HỢP ĐỒNG - CHỈ HIỂN THỊ VỚI CƯỚI STUDIO */}
                            {isWedding && (
                                <button
                                    onClick={handlePrint}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-md transition-colors text-sm font-bold"
                                >
                                    <PrinterIcon className="h-5 w-5" />
                                    <span>In hợp đồng (PDF)</span>
                                </button>
                            )}

                            <button onClick={onClose} className="text-app-secondary hover:text-app-primary">
                                <XMarkIcon className="h-6 w-6" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Content Area with scaling logic */}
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
                    <div
                        className="bg-white shadow-2xl mx-auto h-full"
                    >
                        <PrintableContract contract={contract} studioInfo={studioInfo} />
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {/* 1. Portal for printing: Renders content into #print-root which is only visible for @media print */}
            {ReactDOM.createPortal(
                <PrintableContract contract={contract} studioInfo={studioInfo} />,
                printRoot
            )}

            {/* 2. Hidden source for html2canvas & popup print: Needs to be in the DOM but not visible on screen */}
            <div style={{ position: 'absolute', left: '-9999px', top: 0, width: '21cm' }} aria-hidden="true">
                <div id="printable-contract-source-for-canvas">
                    <PrintableContract contract={contract} studioInfo={studioInfo} />
                </div>
            </div>

            {/* 3. The main preview UI Modal - Moved to Portal to ensure Z-Index order */}
            {ReactDOM.createPortal(modalContent, document.body)}
        </>
    );
};

export default PrintPreviewModal;
