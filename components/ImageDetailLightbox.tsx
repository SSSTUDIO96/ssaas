
import React, { useState } from 'react';
import { XMarkIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';

interface Detail {
    label: string;
    value: string | React.ReactNode;
}

interface ImageDetailLightboxProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string;
    title: string;
    subtitle?: string;
    details: Detail[];
    hideWatermark?: boolean;
    variant?: 'default' | 'gallery'; // NEW: gallery = fullscreen with toggle info
}

const ImageDetailLightbox: React.FC<ImageDetailLightboxProps> = ({ isOpen, onClose, imageUrl, title, subtitle, details, hideWatermark = false, variant = 'default' }) => {
    const [isDownloading, setIsDownloading] = useState(false);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [showInfo, setShowInfo] = useState(false); // For gallery variant

    if (!isOpen) return null;

    // Function to draw image and watermark on canvas and download
    const handleDownloadWithWatermark = () => {
        setIsDownloading(true);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = imageUrl;

        img.onload = () => {
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;

            if (ctx) {
                ctx.drawImage(img, 0, 0);

                if (subtitle && !hideWatermark) {
                    const fontSize = Math.max(20, img.naturalHeight * 0.04);
                    ctx.font = `bold ${fontSize}px sans-serif`;
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";

                    const text = subtitle.toUpperCase();
                    const textX = canvas.width / 2;
                    const textY = canvas.height * 0.78;

                    const textWidth = ctx.measureText(text).width;
                    const paddingX = fontSize * 0.6;
                    const paddingY = fontSize * 0.3;
                    const bgWidth = textWidth + paddingX * 2;
                    const bgHeight = fontSize + paddingY * 2;
                    const bgX = textX - bgWidth / 2;
                    const bgY = textY - bgHeight / 2;
                    const radius = fontSize * 0.2;

                    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
                    ctx.strokeStyle = "rgba(0, 0, 0, 0.8)";
                    ctx.lineWidth = fontSize * 0.05;

                    ctx.beginPath();
                    ctx.moveTo(bgX + radius, bgY);
                    ctx.lineTo(bgX + bgWidth - radius, bgY);
                    ctx.quadraticCurveTo(bgX + bgWidth, bgY, bgX + bgWidth, bgY + radius);
                    ctx.lineTo(bgX + bgWidth, bgY + bgHeight - radius);
                    ctx.quadraticCurveTo(bgX + bgWidth, bgY + bgHeight, bgX + bgWidth - radius, bgY + bgHeight);
                    ctx.lineTo(bgX + radius, bgY + bgHeight);
                    ctx.quadraticCurveTo(bgX, bgY + bgHeight, bgX, bgY + bgHeight - radius);
                    ctx.lineTo(bgX, bgY + radius);
                    ctx.quadraticCurveTo(bgX, bgY, bgX + radius, bgY);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();

                    ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
                    ctx.fillText(text, textX, textY);
                }

                const link = document.createElement('a');
                link.download = `${title}-${subtitle || 'image'}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
            }
            setIsDownloading(false);
        };

        img.onerror = () => {
            alert("Lỗi tải ảnh để xử lý. Vui lòng thử lại.");
            setIsDownloading(false);
        }
    };

    // ==========================================
    // GALLERY VARIANT: Fullscreen with toggle info
    // ==========================================
    if (variant === 'gallery') {
        return (
            <div
                className="fixed inset-0 bg-black z-[100] flex flex-col animate-fade-in"
                onClick={(e) => { e.stopPropagation(); onClose(); }}
            >
                {/* Close button */}
                <button
                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                    className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50"
                >
                    <XMarkIcon className="w-6 h-6" />
                </button>

                {/* Main image area */}
                <div className="flex-grow flex items-center justify-center overflow-hidden relative" onClick={e => e.stopPropagation()}>
                    <img
                        src={imageUrl}
                        alt={title}
                        className="max-w-full max-h-full object-contain transition-transform duration-500"
                    />

                    {/* Watermark */}
                    {subtitle && !hideWatermark && (
                        <div className="absolute bottom-16 left-1/2 transform -translate-x-1/2 pointer-events-none opacity-90">
                            <span className="text-black font-bold text-sm md:text-lg drop-shadow-sm tracking-wider uppercase border-2 border-black/80 px-3 py-1 rounded-lg bg-white/60 backdrop-blur-[2px]">
                                {subtitle}
                            </span>
                        </div>
                    )}
                </div>

                {/* Toggle Info Button - Always visible at bottom center */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-50" onClick={e => e.stopPropagation()}>
                    <button
                        onClick={() => setShowInfo(!showInfo)}
                        className="flex items-center gap-2 px-5 py-2.5 bg-white/90 dark:bg-gray-800/90 backdrop-blur-md text-gray-800 dark:text-white rounded-full shadow-xl hover:bg-white transition-all text-sm font-bold border border-gray-200/50"
                    >
                        {showInfo ? (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                                </svg>
                                Ẩn thông tin
                            </>
                        ) : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                                </svg>
                                Hiện thông tin
                            </>
                        )}
                    </button>
                </div>

                {/* Info Panel - Slides up from bottom */}
                {showInfo && (
                    <div
                        className="absolute bottom-16 left-0 right-0 z-40 animate-slide-up"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="max-w-lg mx-auto bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg rounded-t-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 overflow-hidden">
                            {/* Title */}
                            <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
                                {subtitle && (
                                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mt-1">{subtitle}</p>
                                )}
                            </div>

                            {/* Details - Scrollable */}
                            <div className="p-4 space-y-3 max-h-[40vh] overflow-y-auto">
                                {details.map((detail, index) => (
                                    <div key={index} className="flex flex-col gap-0.5">
                                        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{detail.label}</span>
                                        <span className="text-sm text-gray-800 dark:text-gray-200 font-medium">{detail.value}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Download button */}
                            {subtitle && !hideWatermark && (
                                <div className="p-3 border-t border-gray-100 dark:border-gray-800">
                                    <button
                                        onClick={handleDownloadWithWatermark}
                                        disabled={isDownloading}
                                        className="w-full py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors text-xs flex items-center justify-center gap-2 disabled:bg-gray-400"
                                    >
                                        {isDownloading ? 'Đang xử lý...' : (
                                            <>
                                                <ArrowDownTrayIcon className="h-4 w-4" />
                                                Tải ảnh kèm Mã số
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // ==========================================
    // DEFAULT VARIANT: Original sidebar layout
    // ==========================================
    return (
        <div
            className="fixed inset-0 bg-black/95 z-[100] flex justify-center items-center p-4 md:p-8 transition-opacity duration-300 animate-fade-in"
            onClick={(e) => { e.stopPropagation(); onClose(); }}
        >
            <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            <div
                className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col md:flex-row overflow-hidden border border-gray-800"
                onClick={e => e.stopPropagation()}
            >
                {/* Image Section */}
                <div
                    className={`bg-black flex items-center justify-center relative overflow-hidden group transition-all duration-300 ${isFullScreen ? 'w-full h-full absolute inset-0 z-50' : 'flex-1 min-h-[300px] md:min-h-0'}`}
                    onClick={() => setIsFullScreen(!isFullScreen)}
                >
                    <img
                        src={imageUrl}
                        alt={title}
                        className={`object-contain transition-transform duration-500 ${isFullScreen ? 'w-full h-full' : 'max-w-full max-h-full w-auto h-auto md:group-hover:scale-105'}`}
                    />

                    {subtitle && !hideWatermark && (
                        <div className="absolute top-[78%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-90">
                            <span className="text-black font-bold text-base md:text-xl drop-shadow-sm tracking-wider uppercase border-2 border-black/80 px-3 py-1 rounded-lg bg-white/60 backdrop-blur-[2px]">
                                {subtitle}
                            </span>
                        </div>
                    )}

                    {!isFullScreen && (
                        <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                            Bấm để phóng to
                        </div>
                    )}
                </div>

                {/* Info Sidebar */}
                {!isFullScreen && (
                    <div className="w-full md:w-[360px] flex-shrink-0 bg-white dark:bg-gray-900 flex flex-col border-l border-gray-100 dark:border-gray-800">
                        <div className="p-6 md:p-8 flex-grow overflow-y-auto custom-scrollbar">
                            <div className="mb-6 border-b border-gray-100 dark:border-gray-800 pb-6">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white leading-tight mb-2 font-serif">{title}</h3>
                                {subtitle && (
                                    <p className="text-sm font-medium text-[var(--color-accent-600)] uppercase tracking-wider bg-[var(--color-accent-50)] dark:bg-[var(--color-accent-900)]/30 w-fit px-2 py-1 rounded font-mono">
                                        {subtitle}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-5">
                                {details.map((detail, index) => (
                                    <div key={index} className="flex flex-col gap-1">
                                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{detail.label}</span>
                                        <span className="text-base text-gray-800 dark:text-gray-200 font-medium break-words">
                                            {detail.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 space-y-3">
                            {subtitle && !hideWatermark && (
                                <button
                                    onClick={handleDownloadWithWatermark}
                                    disabled={isDownloading}
                                    className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors text-sm flex items-center justify-center gap-2 shadow-sm disabled:bg-gray-400"
                                >
                                    {isDownloading ? 'Đang xử lý...' : (
                                        <>
                                            <ArrowDownTrayIcon className="h-5 w-5" />
                                            Tải ảnh kèm Mã số
                                        </>
                                    )}
                                </button>
                            )}
                            <button
                                onClick={onClose}
                                className="w-full py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-bold rounded-lg hover:opacity-90 transition-opacity text-sm"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ImageDetailLightbox;
