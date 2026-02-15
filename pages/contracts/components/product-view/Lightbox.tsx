import React, { useEffect, useState, useCallback } from 'react';
import { downloadFile, saveToPhotos, canShareFiles } from '../../../../utils/downloadHelper';
import { ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface LightboxProps {
    images: { id: string; url: string; name: string; downloadUrl?: string }[];
    initialIndex: number;
    isOpen: boolean;
    onClose: () => void;
    onToggleSelect?: (id: string) => void;
    selectedIds?: string[];
}

const Lightbox: React.FC<LightboxProps> = ({
    images,
    initialIndex,
    isOpen,
    onClose,
    onToggleSelect,
    selectedIds = []
}) => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [isZoomed, setIsZoomed] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setCurrentIndex(initialIndex);
    }, [initialIndex]);

    const handlePrev = useCallback((e?: React.MouseEvent) => {
        e?.stopPropagation();
        setCurrentIndex(prev => (prev > 0 ? prev - 1 : images.length - 1));
        setIsZoomed(false);
    }, [images.length]);

    const handleNext = useCallback((e?: React.MouseEvent) => {
        e?.stopPropagation();
        setCurrentIndex(prev => (prev < images.length - 1 ? prev + 1 : 0));
        setIsZoomed(false);
    }, [images.length]);

    // Keyboard navigation
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') handlePrev();
            if (e.key === 'ArrowRight') handleNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, handlePrev, handleNext]);

    if (!isOpen) return null;

    const currentImage = images[currentIndex];
    const isSelected = selectedIds.includes(currentImage.id);

    return (
        <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-sm flex items-center justify-center animate-fade-in">
            {/* Floating Close Button - Independent of Top Bar */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 z-[9999] p-2 bg-black/50 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all border border-white/20"
                title="Đóng (Esc)"
            >
                <XMarkIcon className="w-8 h-8" />
            </button>

            {/* Top Bar - Info Only */}
            <div
                className={`
                    absolute top-0 inset-x-0 p-4 flex justify-between items-center z-[60] text-white bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300 pointer-events-none
                    ${isZoomed ? 'opacity-0 hover:opacity-100' : 'opacity-100'}
                `}
            >
                <div className="text-sm font-medium pointer-events-auto">
                    {currentIndex + 1} / {images.length}
                </div>
                <div className="flex items-center gap-4 pointer-events-auto mr-12"> {/* mr-12 to avoid overlap with fixed close button */}
                    {onToggleSelect && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleSelect(currentImage.id);
                            }}
                            className={`
                                flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all
                                ${isSelected
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'bg-transparent border-white/50 text-white hover:bg-white/10'}
                            `}
                        >
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'bg-white border-white' : 'border-white'}`}>
                                {isSelected && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                            </div>
                            {isSelected ? 'Đã chọn' : 'Chọn ảnh này'}
                        </button>
                    )}
                    {currentImage.downloadUrl && (
                        <button
                            disabled={saving}
                            onClick={async (e) => {
                                e.stopPropagation();
                                if (saving) return;
                                const url = currentImage.downloadUrl!;
                                const name = currentImage.name;
                                if (canShareFiles()) {
                                    setSaving(true);
                                    await saveToPhotos([{ url, name }]);
                                    setSaving(false);
                                } else {
                                    downloadFile(url, name);
                                }
                            }}
                            className={`p-2 rounded-full transition-colors text-white ${saving ? 'bg-blue-500 animate-pulse cursor-wait' : 'hover:bg-white/10'
                                }`}
                            title={canShareFiles() ? 'Lưu vào Album ảnh' : 'Tải ảnh gốc về máy'}
                        >
                            {saving ? (
                                <svg className="animate-spin w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                </svg>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Main Image Container - Click to Close */}
            <div
                className="absolute inset-0 flex items-center justify-center cursor-zoom-out"
                onClick={onClose}
            >
                {/* Image - Click to Zoom - Stop Propagation */}
                <div
                    className={`relative transition-all duration-300 flex items-center justify-center ${isZoomed ? 'w-full h-full overflow-auto cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsZoomed(!isZoomed);
                    }}
                >
                    <img
                        src={currentImage.url}
                        alt={currentImage.name}
                        className="block object-contain transition-transform duration-300"
                        referrerPolicy="no-referrer"
                        style={{
                            maxWidth: isZoomed ? 'none' : '95vw',
                            maxHeight: isZoomed ? 'none' : '90vh',
                            width: isZoomed ? 'auto' : 'auto',
                            height: isZoomed ? 'auto' : 'auto',
                            transform: isZoomed ? 'scale(1.5)' : 'scale(1)',
                        }}
                    />
                </div>
            </div>

            {/* Navigation Buttons */}
            <button
                onClick={handlePrev}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white hover:bg-white/20 backdrop-blur-md transition-all z-40 hidden sm:flex"
            >
                <ChevronLeftIcon className="w-8 h-8" />
            </button>
            <button
                onClick={handleNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 text-white hover:bg-white/20 backdrop-blur-md transition-all z-40 hidden sm:flex"
            >
                <ChevronRightIcon className="w-8 h-8" />
            </button>

            {/* Caption/Name */}
            <div className="absolute bottom-6 inset-x-0 text-center pointer-events-none">
                <span className="bg-black/50 backdrop-blur-md text-white px-4 py-2 rounded-full text-sm font-medium">
                    {currentImage.name}
                </span>
            </div>
        </div>
    );
};

export default Lightbox;
