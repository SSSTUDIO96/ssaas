
import React, { useState, useRef, useEffect } from 'react';
import { uploadImage } from '../../../services/uploadService';
import { CustomerViewConfig, ServicePageConfig, ComboCategory } from '../../../types';
// import { COMBO_CATEGORIES } from '../../../constants'; // Removed
import { PhotoIcon, CloudArrowUpIcon } from '../../contracts/components/shared/Icons';

import { useContracts, useSettings } from '../../../contexts/AppContext'; // Added useSettings

interface CustomerInterfaceSettingsProps {
    config: CustomerViewConfig;
    setConfig: React.Dispatch<React.SetStateAction<CustomerViewConfig>>;
}

// --- Helper Components ---
const SimpleImageUploader: React.FC<{
    label: string;
    description?: string;
    imageUrl: string;
    onImageChange: (url: string) => void;
}> = ({ label, description, imageUrl, onImageChange }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState(false);

    // Reset error when imageUrl changes
    useEffect(() => {
        setError(false);
    }, [imageUrl]);

    const [uploading, setUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'settings');
                onImageChange(url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setUploading(false);
            }
        }
        // Reset input
        e.target.value = '';
    };

    return (
        <div className="space-y-2">
            <label className="font-semibold text-app-primary text-sm">{label}</label>
            {description && <p className="text-xs text-app-secondary mb-1">{description}</p>}
            <div className="flex items-center gap-4">
                <div className="w-32 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden border border-app shadow-sm shrink-0 flex items-center justify-center relative group">
                    {imageUrl && !error ? (
                        <div className="relative w-full h-full">
                            <img
                                src={imageUrl}
                                alt="Preview"
                                className="w-full h-full object-cover"
                                onError={() => setError(true)}
                            />
                        </div>
                    ) : (
                        <div className="flex items-center justify-center w-full h-full text-gray-400">
                            <PhotoIcon className="w-6 h-6" />
                        </div>
                    )}

                </div>
                <div className="flex-1">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                        key={`file-input-${label}`}
                    />
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('Upload button clicked for:', label);
                            if (fileInputRef.current) {
                                fileInputRef.current.value = ''; // Reset to allow same file selection
                                fileInputRef.current.click();
                            }
                        }}
                        className="text-xs bg-white dark:bg-gray-800 border border-app px-3 py-2 rounded shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                        <PhotoIcon className="h-4 w-4 text-gray-500" /> Tải ảnh mới
                    </button>
                    <button
                        type="button"
                        onClick={() => onImageChange('')}
                        className={`text-[10px] text-red-500 mt-1 hover:underline ${!imageUrl ? 'hidden' : 'block'}`}
                    >
                        Xóa ảnh
                    </button>
                </div>
            </div>
        </div>
    );
}

// --- New Component: Gallery Image Picker Modal ---
const GalleryPickerModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSelect: (imageUrl: string) => void;
    albums: any[];
}> = ({ isOpen, onClose, onSelect, albums }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-4xl max-h-[80vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <h3 className="font-bold text-lg">Chọn ảnh từ Thư viện</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">&times;</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    {albums.map(album => (
                        <div key={album.id} className="mb-6">
                            <h4 className="font-bold text-sm text-gray-500 mb-2 uppercase">{album.name}</h4>
                            <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                                {album.images.map((img: string, idx: number) => (
                                    <div key={idx} onClick={() => { onSelect(img); onClose(); }} className="aspect-square cursor-pointer hover:opacity-80 border-2 border-transparent hover:border-blue-500 rounded overflow-hidden">
                                        <img src={img} className="w-full h-full object-cover" loading="lazy" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// --- Restored Component: Image Positioner (for Home Page) ---
const ImagePositioner: React.FC<{
    imageUrl: string;
    position: { x: number; y: number };
    zoom: number;
    onPositionChange: (pos: { x: number; y: number }) => void;
    onZoomChange: (zoom: number) => void;
}> = ({ imageUrl, position, zoom, onPositionChange, onZoomChange }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;

        // Simple sensitivity factor
        const sensitive = 0.1;

        let newX = position.x - (dx * sensitive);
        let newY = position.y - (dy * sensitive);

        // Clamping (0-100)
        newX = Math.max(0, Math.min(100, newX));
        newY = Math.max(0, Math.min(100, newY));

        onPositionChange({ x: newX, y: newY });
        setDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleMouseUp = () => setIsDragging(false);

    return (
        <div className="space-y-4">
            <div
                ref={containerRef}
                className="relative w-full h-[400px] bg-gray-900 rounded-lg overflow-hidden cursor-move border border-gray-600 shadow-inner group"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                {imageUrl ? (
                    <>
                        <img
                            src={imageUrl}
                            alt="Preview"
                            className="absolute w-full h-full object-cover pointer-events-none transition-transform duration-75"
                            style={{
                                objectPosition: `${position.x}% ${position.y}%`,
                                transform: `scale(${zoom / 100})`
                            }}
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                                (e.target as HTMLImageElement).parentElement?.querySelector('.broken-img-fallback')?.classList.remove('hidden');
                            }}
                        />
                        <div className="broken-img-fallback hidden absolute inset-0 flex items-center justify-center text-gray-500 bg-gray-900 pointer-events-none">
                            <div className="text-center">
                                <PhotoIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                <span>Ảnh lỗi hoặc không tồn tại</span>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        <div className="text-center">
                            <PhotoIcon className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <span>Chưa có ảnh</span>
                        </div>
                    </div>
                )}

                <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity">
                    Kéo để căn chỉnh vị trí
                </div>
            </div>

            <div className="flex items-center gap-4">
                <span className="text-sm font-bold text-gray-600 min-w-[80px]">Độ phóng đại:</span>
                <input
                    type="range"
                    min="100"
                    max="200"
                    value={zoom}
                    onChange={(e) => onZoomChange(Number(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-sm font-bold text-blue-600 w-12">{zoom}%</span>
            </div>
        </div>
    );
};

// --- New Component: Service Page Visual Editor ---
// --- New Component: Service Page Visual Editor ---
const ServicePageEditor: React.FC<{
    config: ServicePageConfig;
    onChange: (newConfig: ServicePageConfig) => void;
    albums: any[];
}> = ({ config, onChange, albums }) => {
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [heroUploading, setHeroUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setHeroUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'settings');
                handleChange('heroImage', url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setHeroUploading(false);
            }
        }
        // Reset value to allow re-upload
        e.target.value = '';
    };

    // Slogan Drag State
    const [isSloganDragging, setIsSloganDragging] = useState(false);

    // Image Drag State
    const [isImageDragging, setIsImageDragging] = useState(false);
    const [imageDragStart, setImageDragStart] = useState({ x: 0, y: 0 });
    const [imageError, setImageError] = useState(false);

    // Reset error when image changes
    useEffect(() => {
        setImageError(false);
    }, [config.heroImage]);

    const handleChange = (field: keyof ServicePageConfig, value: any) => {
        onChange({ ...config, [field]: value });
    };

    const handleStyleChange = (field: string, value: any) => {
        const currentStyle = config.sloganStyle || {
            color: '#ffffff', fontSize: '3rem', fontFamily: 'serif', top: 50, left: 50, textAlign: 'center', textShadow: 'lg'
        };
        onChange({
            ...config,
            sloganStyle: { ...currentStyle, [field]: value }
        });
    };

    // --- Slogan Dragging ---
    const handleSloganDragStart = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent image drag
        setIsSloganDragging(true);
    };

    const handleSloganMove = (e: React.MouseEvent) => {
        if (!isSloganDragging || !containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        handleStyleChange('left', Math.min(100, Math.max(0, x)));
        handleStyleChange('top', Math.min(100, Math.max(0, y)));
    };

    // --- Image Dragging ---
    const handleImageDragStart = (e: React.MouseEvent) => {
        if (!config.heroImage) return;
        setIsImageDragging(true);
        setImageDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleImageMove = (e: React.MouseEvent) => {
        // If dragging slogan, priority is slogan
        if (isSloganDragging) {
            handleSloganMove(e);
            return;
        }

        if (!isImageDragging) return;

        const dx = e.clientX - imageDragStart.x;
        const dy = e.clientY - imageDragStart.y;

        const sensitive = 0.1;
        const currentPos = config.heroImagePosition || { x: 50, y: 50 };

        let newX = currentPos.x - (dx * sensitive);
        let newY = currentPos.y - (dy * sensitive);

        newX = Math.max(0, Math.min(100, newX));
        newY = Math.max(0, Math.min(100, newY));

        handleChange('heroImagePosition', { x: newX, y: newY });
        setImageDragStart({ x: e.clientX, y: e.clientY });
    };

    const handleMouseUp = () => {
        setIsSloganDragging(false);
        setIsImageDragging(false);
    };

    const sloganStyle = config.sloganStyle || {
        color: '#ffffff', fontSize: '3rem', fontFamily: 'serif', top: 50, left: 50, textAlign: 'center', textShadow: 'lg'
    };

    const imagePos = config.heroImagePosition || { x: 50, y: 50 };
    const imageZoom = config.heroImageZoom || 100;

    return (
        <div className="space-y-6 animate-fade-in" onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
            <GalleryPickerModal isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} onSelect={(url) => handleChange('heroImage', url)} albums={albums} />

            <div className="flex justify-between items-center border-b border-blue-200 pb-2">
                <div>
                    <h4 className="font-bold text-lg text-blue-600">{config.category}</h4>
                    <p className="text-xs text-app-secondary">Kéo ảnh để căn chỉnh, Kéo chữ để thay đổi vị trí</p>
                </div>
                {/* ... existing link ... */}
            </div>

            {/* LIVE PREVIEW BOX */}
            <div
                ref={containerRef}
                className={`relative w-full h-[400px] rounded-xl overflow-hidden shadow-lg border-2 border-gray-300 group select-none bg-gray-900 ${isImageDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                onMouseMove={handleImageMove}
                onMouseDown={handleImageDragStart}
            >
                {config.heroImage && !imageError ? (
                    <img
                        src={config.heroImage}
                        className="w-full h-full object-cover transition-transform duration-75 pointer-events-none"
                        style={{
                            objectPosition: `${imagePos.x}% ${imagePos.y}%`,
                            transform: `scale(${imageZoom / 100})`
                        }}
                        onError={() => setImageError(true)}
                    />
                ) : (
                    // No Image or Error state
                    <div className="w-full h-full flex items-center justify-center text-gray-500 bg-gray-100 dark:bg-gray-800">
                        <div className="text-center">
                            <PhotoIcon className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <span>{imageError ? 'Ảnh lỗi' : 'Chưa có ảnh bìa'}</span>
                        </div>
                    </div>
                )}

                <div className="absolute inset-0 bg-black/20 pointer-events-none"></div>

                {/* Draggable Slogan */}
                <div
                    className="absolute cursor-move z-10 p-2 border border-transparent hover:border-white/50 rounded transition-colors"
                    style={{
                        top: `${sloganStyle.top}%`,
                        left: `${sloganStyle.left}%`,
                        transform: 'translate(-50%, -50%)',
                        color: sloganStyle.color,
                        textAlign: sloganStyle.textAlign as any,
                        width: '80%'
                    }}
                    onMouseDown={handleSloganDragStart}
                >
                    {/* ... Text contents ... */}
                    <span
                        className="font-bold leading-tight"
                        style={{
                            fontSize: sloganStyle.fontSize,
                            fontFamily: sloganStyle.fontFamily === 'serif' ? 'Playfair Display, serif' : 'Inter, sans-serif',
                            textShadow: sloganStyle.textShadow === 'none' ? 'none' : '2px 2px 4px rgba(0,0,0,0.8)'
                        }}
                    >
                        {config.slogan || 'Slogan Mặc Định'}
                    </span>
                    <p className="text-white/80 text-sm mt-2 font-sans font-normal drop-shadow-md">{config.description}</p>
                </div>

                {/* Floating Toolbar */}
                <div className="absolute bottom-4 right-4 flex gap-2 z-20" onMouseDown={e => e.stopPropagation()}>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="image/*"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-white/90 backdrop-blur text-gray-800 px-3 py-1.5 rounded-lg text-xs font-bold shadow hover:bg-white flex items-center gap-2"
                    >
                        <CloudArrowUpIcon className="w-4 h-4" /> Tải ảnh từ máy
                    </button>
                    {/* Stop propagation so clicking buttons doesn't drag image */}
                    <button
                        onClick={() => setIsGalleryOpen(true)}
                        className="bg-white/90 backdrop-blur text-gray-800 px-3 py-1.5 rounded-lg text-xs font-bold shadow hover:bg-white flex items-center gap-2"
                    >
                        <PhotoIcon className="w-4 h-4" /> Chọn ảnh từ Album
                    </button>
                    {/* ... */}
                </div>
            </div>

            {/* Zoom Control */}
            <div className="flex items-center gap-4 px-2">
                <span className="text-sm font-bold text-gray-600 min-w-[80px]">Độ phóng đại:</span>
                <input
                    type="range"
                    min="100"
                    max="200"
                    value={imageZoom}
                    onChange={(e) => handleChange('heroImageZoom', Number(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <span className="text-sm font-bold text-blue-600 w-12">{imageZoom}%</span>
            </div>


            {/* CONTROLS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-app">
                <div className="space-y-4">
                    <h5 className="font-bold text-sm text-gray-500 uppercase border-b pb-1">Nội dung</h5>
                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Slogan</label>
                        <input type="text" value={config.slogan} onChange={e => handleChange('slogan', e.target.value)} className="w-full p-2 border rounded bg-white text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Mô tả ngắn</label>
                        <textarea rows={2} value={config.description} onChange={e => handleChange('description', e.target.value)} className="w-full p-2 border rounded bg-white text-sm" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Video Intro (URL)</label>
                        <input type="text" value={config.heroVideoUrl || ''} onChange={e => handleChange('heroVideoUrl', e.target.value)} className="w-full p-2 border rounded bg-white text-sm" placeholder="Youtube Embed Link..." />
                    </div>
                </div>

                <div className="space-y-4">
                    <h5 className="font-bold text-sm text-gray-500 uppercase border-b pb-1">Giao diện Chữ</h5>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-bold text-gray-500 block mb-1">Màu chữ</label>
                            <input type="color" value={sloganStyle.color} onChange={e => handleStyleChange('color', e.target.value)} className="w-full h-10 p-1 border rounded cursor-pointer" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 block mb-1">Cỡ chữ</label>
                            <select value={sloganStyle.fontSize} onChange={e => handleStyleChange('fontSize', e.target.value)} className="w-full p-2 border rounded text-sm bg-white">
                                <option value="2rem">Nhỏ (2rem)</option>
                                <option value="3rem">Vừa (3rem)</option>
                                <option value="4rem">Lớn (4rem)</option>
                                <option value="5rem">Rất lớn (5rem)</option>
                                <option value="6rem">Khổng lồ (6rem)</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 block mb-1">Font chữ</label>
                            <select value={sloganStyle.fontFamily} onChange={e => handleStyleChange('fontFamily', e.target.value)} className="w-full p-2 border rounded text-sm bg-white">
                                <option value="serif">Có chân (Sang trọng)</option>
                                <option value="sans">Không chân (Hiện đại)</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 block mb-1">Căn lề</label>
                            <select value={sloganStyle.textAlign} onChange={e => handleStyleChange('textAlign', e.target.value)} className="w-full p-2 border rounded text-sm bg-white">
                                <option value="left">Trái</option>
                                <option value="center">Giữa</option>
                                <option value="right">Phải</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Nội dung bổ trợ (Edu-Content)</label>
                <textarea rows={3} value={config.eduContent || ''} onChange={e => handleChange('eduContent', e.target.value)} className="w-full p-2 border rounded bg-white text-sm" placeholder="Nhập các lưu ý, lời khuyên cho khách hàng..." />
            </div>

            {/* Concept Section Customization */}
            <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800 space-y-4 mt-4">
                <h5 className="font-bold text-sm text-purple-700 dark:text-purple-300 uppercase border-b border-purple-200 pb-1">Phần Concept (Phong cách & Xu hướng)</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Tiêu đề nhỏ (Label)</label>
                        <input
                            type="text"
                            value={config.conceptSectionLabel || ''}
                            onChange={e => handleChange('conceptSectionLabel', e.target.value)}
                            className="w-full p-2 border rounded bg-white text-sm"
                            placeholder="Mặc định: Phong cách & Xu hướng"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 block mb-1">Tiêu đề chính (Title)</label>
                        <input
                            type="text"
                            value={config.conceptSectionTitle || ''}
                            onChange={e => handleChange('conceptSectionTitle', e.target.value)}
                            className="w-full p-2 border rounded bg-white text-sm"
                            placeholder="Mặc định: Đa dạng Concept - Đậm chất Nghệ thuật"
                        />
                    </div>
                </div>
                <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Mô tả phần Concept</label>
                    <textarea
                        rows={2}
                        value={config.conceptSectionDescription || ''}
                        onChange={e => handleChange('conceptSectionDescription', e.target.value)}
                        className="w-full p-2 border rounded bg-white text-sm"
                        placeholder="Mặc định: Tại Studio, chúng tôi liên tục cập nhật những xu hướng chụp ảnh mới nhất..."
                    />
                </div>
            </div>

            {/* Section Visibility */}
            <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800 mt-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h5 className="font-semibold text-orange-800 dark:text-orange-200">Hiển thị Bảng Giá Gói Dịch Vụ</h5>
                        <p className="text-xs text-orange-600 dark:text-orange-300">Tắt nếu không muốn hiển thị phần gói dịch vụ combo trên trang landing.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={config.showPricingSection !== false}
                            onChange={(e) => handleChange('showPricingSection', e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:bg-orange-500 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                </div>
            </div>
        </div>
    );
};

// --- Main Switcher Logic ---
const CustomerInterfaceSettings: React.FC<CustomerInterfaceSettingsProps> = ({ config, setConfig }) => {
    const { galleryAlbums, comboPackages } = useContracts();

    // Global Config
    const {
        customerViewConfig,
        setCustomerViewConfig,
        themeColors,
        setThemeColors,
        serviceCategories,
        studioInfo
    } = useSettings();

    // Fallback if useSettings isn't providing categories correctly yet, but it should be fixed now
    const categoriesToUse = serviceCategories && serviceCategories.length > 0 ? serviceCategories : ['Cưới Studio', 'Baby', 'Gia đình', 'Sinh Nhật', 'Bầu', 'Concept', 'Couple', 'Kỷ yếu', 'Khác'];

    const [enableSnow, setEnableSnow] = useState(config.enableSnowEffect || false);

    // Tab State: 'HOME' or specific category
    const [activeTab, setActiveTab] = useState<string>('HOME');

    // Dynamic Categories derived from actual packages + defaults
    // Note: We use the global serviceCategories as the primary source of truth now.
    const dynamicCategories = React.useMemo(() => {
        return categoriesToUse;
    }, [categoriesToUse]);

    // Home Page Config State
    const [homeImage, setHomeImage] = useState(config.imageUrl || '');
    const [homePos, setHomePos] = useState(config.position || { x: 50, y: 50 });
    const [homeZoom, setHomeZoom] = useState(config.zoom || 100);
    const [aboutImage, setAboutImage] = useState(config.aboutImageUrl || '');

    // Service Pages Config State
    const [servicePages, setServicePages] = useState<ServicePageConfig[]>(config.servicePages || []);

    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    useEffect(() => {
        setEnableSnow(config.enableSnowEffect || false);
        setHomeImage(config.imageUrl || '');
        setHomePos(config.position || { x: 50, y: 50 });
        setHomeZoom(config.zoom || 100);
        setAboutImage(config.aboutImageUrl || '');
        if (config.servicePages) setServicePages(config.servicePages);
    }, [config]);

    const handleSave = () => {
        setSaveState('saving');
        setConfig(prev => ({
            ...prev,
            imageUrl: homeImage,
            position: homePos,
            zoom: homeZoom,
            aboutImageUrl: aboutImage,
            enableSnowEffect: enableSnow,
            servicePages: servicePages
        }));
        setTimeout(() => setSaveState('saved'), 500);
    };

    const handleServiceConfigChange = (newConfig: ServicePageConfig) => {
        setServicePages(prev => {
            const index = prev.findIndex(p => p.category === newConfig.category);
            if (index !== -1) {
                // Update existing
                const updated = [...prev];
                updated[index] = newConfig;
                return updated;
            } else {
                // Add new
                return [...prev, newConfig];
            }
        });
    };

    const studioName = studioInfo?.name || 'SS STUDIO';
    const defaultEduContent = activeTab === 'Cưới Studio'
        ? `"Ngoài những concept có sẵn trong bộ sưu tập, EKIP ${studioName} luôn lắng nghe ý kiến từ cô dâu và chú rể để hỗ trợ xây dựng những concept **đúng ý và phong cách riêng** của 2 bạn nhất. Hãy chia sẻ câu chuyện của bạn, chúng tôi sẽ vẽ nó bằng hình ảnh!"`
        : `"Ngoài những concept có sẵn, EKIP ${studioName} luôn lắng nghe ý kiến từ khách hàng để xây dựng những concept **đúng ý và phong cách riêng** nhất. Hãy chia sẻ mong muốn của bạn với chúng tôi!"`;

    // Auto-init default config if missing
    const foundConfig = servicePages.find(p => p.category === activeTab);
    const currentServiceConfig = foundConfig ? {
        ...foundConfig,
        eduContent: foundConfig.eduContent || defaultEduContent
    } : {
        category: activeTab,
        slogan: activeTab, // Default slogan
        description: '',
        heroImage: '',
        heroVideoUrl: '',
        eduContent: defaultEduContent,
        sloganStyle: { color: '#ffffff', fontSize: '3rem', fontFamily: 'serif', top: 50, left: 50, textAlign: 'center', textShadow: 'lg' }
    } as ServicePageConfig;

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8 space-y-10">
            <div>
                <h3 className="text-xl font-bold text-app-primary border-b border-app pb-2 mb-4">Cài đặt Giao diện Khách hàng</h3>
            </div>

            {/* Global Effects (Snow) */}
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800 flex items-center justify-between">
                <div>
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200">Hiệu ứng Tuyết rơi (Snowfall)</h4>
                    <p className="text-sm text-blue-600 dark:text-blue-300">Bật hiệu ứng này để tạo không khí mùa đông/lễ hội trên toàn bộ website.</p>
                </div>
                <div className="flex items-center">
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={enableSnow} onChange={(e) => setEnableSnow(e.target.checked)} />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                </div>
            </div>

            {/* Main Tabs */}
            <div>
                <h3 className="text-lg font-bold text-app-primary mb-4">Cấu hình Trang Hiển thị</h3>

                {/* Tabs Header */}
                <div className="flex gap-2 overflow-x-auto pb-2 mb-6 border-b border-app">
                    <button
                        onClick={() => setActiveTab('HOME')}
                        className={`px-6 py-2 rounded-t-lg text-sm font-bold whitespace-nowrap transition-colors border-t border-x border-b-0 ${activeTab === 'HOME'
                            ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 border-indigo-200'
                            : 'bg-transparent text-gray-500 border-transparent hover:bg-gray-50'
                            }`}
                    >
                        🏠 Trang Chủ (Gốc)
                    </button>
                    {dynamicCategories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setActiveTab(cat)}
                            className={`px-4 py-2 rounded-t-lg text-sm font-bold whitespace-nowrap transition-colors border-t border-x border-b-0 ${activeTab === cat
                                ? 'bg-gray-100 dark:bg-gray-800 text-blue-600 border-app'
                                : 'bg-transparent text-gray-500 border-transparent hover:bg-gray-50'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="animate-fade-in">
                    {activeTab === 'HOME' ? (
                        <div className="space-y-6">
                            <div>
                                {/* Visual Editor for Home Page */}
                                <ServicePageEditor
                                    config={{
                                        category: 'Trang Chủ (Gốc)' as any,
                                        heroImage: homeImage,
                                        heroImagePosition: homePos,
                                        heroImageZoom: homeZoom,
                                        slogan: config.homeSlogan || 'Slogan Mặc Định',
                                        description: config.homeDescription || '',
                                        eduContent: config.homeEduContent || '',
                                        heroVideoUrl: config.homeVideoUrl,
                                        sloganStyle: config.homeSloganStyle
                                    }}
                                    onChange={(newVal) => {
                                        // Update Local State for immediate feedback
                                        setHomeImage(newVal.heroImage);
                                        setHomePos(newVal.heroImagePosition || { x: 50, y: 50 });
                                        setHomeZoom(newVal.heroImageZoom || 100);

                                        // Update Global Config to prevent useEffect reversion
                                        setConfig(prev => ({
                                            ...prev,
                                            imageUrl: newVal.heroImage,
                                            position: newVal.heroImagePosition || { x: 50, y: 50 },
                                            zoom: newVal.heroImageZoom || 100,
                                            homeSlogan: newVal.slogan,
                                            homeDescription: newVal.description,
                                            homeEduContent: newVal.eduContent,
                                            homeVideoUrl: newVal.heroVideoUrl,
                                            homeSloganStyle: newVal.sloganStyle
                                        }));
                                    }}
                                    albums={galleryAlbums}
                                />

                                <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100 mt-6">
                                    <h4 className="font-bold text-indigo-800 mb-2">Cài đặt Ảnh Giới Thiệu (About Image)</h4>
                                    <SimpleImageUploader
                                        label="Ảnh Giới Thiệu / Team"
                                        imageUrl={aboutImage}
                                        onImageChange={(url) => {
                                            setAboutImage(url);
                                            setConfig(prev => ({ ...prev, aboutImageUrl: url }));
                                        }}
                                        description="Hình ảnh hiển thị ở phần giới thiệu studio trên trang chủ."
                                    />
                                </div>
                            </div>

                            {/* Section Content Configuration */}
                            <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-6">
                                <h4 className="font-bold text-gray-800 border-b pb-2">Nội dung các phần (Sections Content)</h4>

                                {/* Pricing Section */}
                                <div className="space-y-3">
                                    <h5 className="font-semibold text-blue-600 text-sm">Phần 1: Bảng Giá (Services)</h5>
                                    <div className="grid grid-cols-1 gap-3">
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Tiêu đề (Title)</label>
                                            <input
                                                type="text"
                                                value={config.pricingTitle || ''}
                                                onChange={e => setConfig({ ...config, pricingTitle: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Bảng Giá Dịch Vụ Nổi Bật"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Mô tả phụ (Subtitle)</label>
                                            <textarea
                                                rows={2}
                                                value={config.pricingSubtitle || ''}
                                                onChange={e => setConfig({ ...config, pricingSubtitle: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Lựa chọn gói chụp phù hợp nhất..."
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Products Section */}
                                <div className="space-y-3 pt-4 border-t border-gray-100">
                                    <h5 className="font-semibold text-blue-600 text-sm">Phần 2: Sản Phẩm (Products)</h5>
                                    <div className="grid grid-cols-1 gap-3">
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Tiêu đề (Title)</label>
                                            <input
                                                type="text"
                                                value={config.productsTitle || ''}
                                                onChange={e => setConfig({ ...config, productsTitle: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Sản Phẩm Ảnh Cao Cấp"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Mô tả phụ (Subtitle)</label>
                                            <textarea
                                                rows={2}
                                                value={config.productsSubtitle || ''}
                                                onChange={e => setConfig({ ...config, productsSubtitle: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Chất lượng in ấn sắc nét..."
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* About Section */}
                                <div className="space-y-3 pt-4 border-t border-gray-100">
                                    <h5 className="font-semibold text-blue-600 text-sm">Phần 3: Về Chúng Tôi (About Us)</h5>
                                    <div className="grid grid-cols-1 gap-3">
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Tiêu đề (Title)</label>
                                            <input
                                                type="text"
                                                value={config.aboutTitle || ''}
                                                onChange={e => setConfig({ ...config, aboutTitle: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Chuyên nghiệp, Tận tâm & Sáng tạo"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Nội dung (Content)</label>
                                            <textarea
                                                rows={4}
                                                value={config.aboutContent || ''}
                                                onChange={e => setConfig({ ...config, aboutContent: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Tại Studio..., chúng tôi tin rằng..."
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Team Section */}
                                <div className="space-y-3 pt-4 border-t border-gray-100">
                                    <h5 className="font-semibold text-blue-600 text-sm">Phần 4: Đội Ngũ (Team)</h5>
                                    <div className="grid grid-cols-1 gap-3">
                                        <div>
                                            <label className="text-xs font-bold text-gray-500 block mb-1">Tiêu đề (Title)</label>
                                            <input
                                                type="text"
                                                value={config.teamTitle || ''}
                                                onChange={e => setConfig({ ...config, teamTitle: e.target.value })}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder="Mặc định: Gặp gỡ EKIP Sáng tạo"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div>
                            {currentServiceConfig ? (
                                <ServicePageEditor config={currentServiceConfig} onChange={handleServiceConfigChange} albums={galleryAlbums} />
                            ) : (
                                <div className="p-8 text-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                                    <p className="text-gray-500 italic mb-2">Chưa có cấu hình riêng cho nhóm dịch vụ này.</p>
                                    <p className="text-xs text-gray-400">Vui lòng liên hệ Admin để khởi tạo dữ liệu ban đầu cho {activeTab}.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex justify-end pt-6 border-t border-app mt-8">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saveState === 'saving'}
                    className={`flex items-center justify-center font-bold py-3 px-6 rounded-lg shadow-md transition-all duration-300 w-40
                        ${saveState === 'saving'
                            ? 'bg-gray-400 dark:bg-gray-600 text-white cursor-not-allowed'
                            : saveState === 'saved'
                                ? 'bg-green-600 text-white'
                                : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white'
                        }`}
                >
                    {saveState === 'saving' ? 'Đang lưu...' : saveState === 'saved' ? 'Đã lưu!' : 'Lưu thay đổi'}
                </button>
            </div>
        </div>
    );
};

export default CustomerInterfaceSettings;
