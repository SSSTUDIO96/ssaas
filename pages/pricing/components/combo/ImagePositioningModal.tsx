import React, { useState, useEffect, useRef } from 'react';
import { GroupImage } from '../../../../data/pricing/groupImages';
import { uploadImage } from '../../../../services/uploadService';

interface ImagePositioningModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (newImage: GroupImage) => void;
    initialImage: GroupImage;
}

const ImagePositioningModal: React.FC<ImagePositioningModalProps> = ({ isOpen, onClose, onSave, initialImage }) => {
    const [imageSrc, setImageSrc] = useState(initialImage.url);
    const [position, setPosition] = useState({ x: 50, y: 50 });
    const [zoom, setZoom] = useState(100);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0, posX: 50, posY: 50 });
    const [isProcessing, setIsProcessing] = useState(false);
    const previewRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setImageSrc(initialImage.url);
            const [xStr, yStr] = initialImage.position.split(' ');
            setPosition({
                x: parseFloat(xStr) || 50,
                y: parseFloat(yStr) || 50
            });
            setZoom(initialImage.size ? parseFloat(initialImage.size) : 100);
        }
    }, [isOpen, initialImage]);

    if (!isOpen) return null;

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setIsProcessing(true);

            try {
                const url = await uploadImage(file, 'packages');
                setImageSrc(url);
                setPosition({ x: 50, y: 50 });
                setZoom(100);
            } catch (err) {
                console.error('Upload failed:', err);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setIsProcessing(false);
            }

            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY, posX: position.x, posY: position.y });
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!isDragging || !previewRef.current) return;
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;

        const { width, height } = previewRef.current.getBoundingClientRect();

        // Adjust mouse movement based on zoom level
        const moveX = (dx / width) * 100;
        const moveY = (dy / height) * 100;

        const newX = dragStart.posX - moveX;
        const newY = dragStart.posY - moveY;

        setPosition({
            x: Math.max(0, Math.min(100, newX)),
            y: Math.max(0, Math.min(100, newY))
        });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleSave = () => {
        onSave({
            url: imageSrc,
            position: `${position.x.toFixed(2)}% ${position.y.toFixed(2)}%`,
            size: `${zoom.toFixed(2)}%`
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-3xl m-4" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">Chỉnh sửa ảnh bìa</h3>
                </div>
                <div className="p-6 space-y-4">
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-app-secondary">Kéo để di chuyển, dùng thanh trượt để phóng to/thu nhỏ.</p>
                        <span className="text-xs font-bold text-[var(--color-accent-600)] uppercase tracking-wider">Xem trước hiển thị</span>
                    </div>

                    <div className="relative aspect-[4/1] w-full bg-gray-200 dark:bg-gray-700 rounded-md overflow-hidden ring-1 ring-app">
                        {isProcessing && (
                            <div className="absolute inset-0 z-20 bg-black/50 flex flex-col items-center justify-center text-white">
                                <svg className="animate-spin h-8 w-8 text-white mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span className="text-sm font-medium">Đang xử lý ảnh tối ưu...</span>
                            </div>
                        )}
                        <div
                            ref={previewRef}
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                            className="w-full h-full bg-no-repeat transition-transform duration-75"
                            style={{
                                backgroundImage: `url(${imageSrc})`,
                                backgroundPosition: `${position.x}% ${position.y}%`,
                                backgroundSize: `${zoom}%`,
                                cursor: isDragging ? 'grabbing' : 'grab'
                            }}
                        />
                    </div>

                    <div className="flex items-center space-x-4 pt-2">
                        <label htmlFor="zoom" className="text-sm font-medium text-app-secondary whitespace-nowrap">Phóng to:</label>
                        <input
                            id="zoom"
                            type="range"
                            min="100"
                            max="300"
                            value={zoom}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                        />
                        <span className="text-sm text-app-secondary w-12 text-right">{zoom}%</span>
                    </div>

                    <div>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full text-center py-2 px-4 border border-app rounded-md text-sm font-medium text-app-secondary hover:bg-app-hover"
                        >
                            Tải ảnh mới...
                        </button>
                    </div>
                </div>
                <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                    <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                    <button type="button" onClick={handleSave} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu</button>
                </div>
            </div>
        </div>
    );
};

export default ImagePositioningModal;