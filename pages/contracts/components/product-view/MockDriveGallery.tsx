import React, { useState, useEffect } from 'react';
import Lightbox from './Lightbox';

interface MockImage {
    id: string;
    url: string;
    name: string;
}

interface MockDriveGalleryProps {
    link?: string;
    selectedIds: string[];
    onToggleSelect: (photo: { id: string; name: string; url: string; downloadUrl?: string }) => void;
    multiSelect?: boolean;
    seed: string; // To generate consistent random images based on context (e.g. 'original' vs 'edited')
    showNotesInput?: boolean;
    notes?: Record<string, string>;
    onNoteChange?: (id: string, note: string) => void;
    onImagesLoaded?: (images: MockImage[]) => void;
    mode?: 'selection' | 'print_count'; // New prop
    printCounts?: Record<string, number>; // Count per photo ID
    onIncrement?: (photo: MockImage) => void;
    onDecrement?: (photo: MockImage) => void;
    // New Props for Likes & Filters
    likedIds?: string[];
    onToggleLike?: (photo: MockImage) => void;
    downloadedIds?: string[];
    filterMode?: 'all' | 'liked' | 'selected' | 'downloaded';
    readOnlyLikes?: boolean;
    useServiceAccount?: boolean;
}

const MockDriveGallery: React.FC<MockDriveGalleryProps> = ({
    link,
    selectedIds,
    onToggleSelect,
    multiSelect = true,
    seed,
    showNotesInput = false,
    notes = {},
    onNoteChange,
    onImagesLoaded,
    mode = 'selection',
    printCounts = {},
    onIncrement,
    onDecrement,
    likedIds,
    onToggleLike,
    downloadedIds,
    filterMode = 'all',
    readOnlyLikes = false,
    useServiceAccount = false
}) => {

    const [images, setImages] = useState<MockImage[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [viewSize, setViewSize] = useState<'S' | 'M' | 'L' | 'XL'>('M');

    // Lightbox State
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Determine if Service Account mode is active (prop from parent)
    const hasServiceAccount = useServiceAccount;

    // Extract folder ID from a Drive URL or plain ID
    const extractFolderId = (linkOrId: string): string => {
        if (!linkOrId) return '';
        if (linkOrId.includes('drive.google.com')) {
            const match = linkOrId.match(/[-\w]{25,}/);
            return match ? match[0] : linkOrId;
        }
        return linkOrId;
    };

    useEffect(() => {
        setLoading(true);
        setError(null);

        if (!link) {
            setImages([]);
            setLoading(false);
            return;
        }

        const fetchImages = async () => {
            // ★ PRIORITY 1: Service Account backend proxy (zero popup, real Drive data)
            if (hasServiceAccount) {
                try {
                    const { driveBackendProxy } = await import('../../../../services/googleDriveService');
                    const folderId = extractFolderId(link);
                    const result = await driveBackendProxy.listFiles(folderId);
                    const files = result.files || [];

                    const mappedImages: MockImage[] = files
                        .filter((f: any) => f.mimeType?.startsWith('image/'))
                        .map((f: any) => ({
                            id: f.id,
                            name: f.name,
                            url: f.thumbnailLink ? f.thumbnailLink.replace('=s220', '=s1600') : `https://drive.google.com/thumbnail?id=${f.id}&sz=w1600`,
                            downloadUrl: f.webContentLink || `https://drive.google.com/uc?export=download&id=${f.id}`,
                        }));

                    setImages(mappedImages);
                    onImagesLoaded && onImagesLoaded(mappedImages);
                } catch (err: any) {
                    console.error("Drive Backend Proxy Error:", err);
                    setError("Không thể tải ảnh từ Google Drive. Lỗi: " + (err?.message || 'Unknown'));
                } finally {
                    setLoading(false);
                }
            }
            // ★ FALLBACK: Mock demo images (no Drive configured)
            else {
                setTimeout(() => {
                    const DEMO_IMAGES = [
                        'https://images.unsplash.com/photo-1519741497674-611481863552',
                        'https://images.unsplash.com/photo-1511285560982-1356c11d4606',
                        'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8',
                        'https://images.unsplash.com/photo-1520854221256-17451cc330e7',
                        'https://images.unsplash.com/photo-1606800052052-a08af7148866',
                        'https://images.unsplash.com/photo-1522673607200-1645062cd958',
                        'https://images.unsplash.com/photo-1469334031218-e382a71b716b',
                        'https://images.unsplash.com/photo-1604017011826-d3b4c23f8914',
                        'https://images.unsplash.com/photo-1583939003579-730e3918a45a',
                        'https://images.unsplash.com/photo-1519225448526-06491a163495',
                        'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6',
                        'https://images.unsplash.com/photo-1596386461350-326e97449086'
                    ];

                    const mockImages: MockImage[] = Array.from({ length: 48 }).map((_, i) => {
                        const id = `${seed}-photo-${i + 1}`;
                        const url = DEMO_IMAGES[i % DEMO_IMAGES.length];
                        const photoCode = 6541 + i;
                        return {
                            id,
                            name: `SST${photoCode}.JPG`,
                            url: `${url}?auto=format&fit=crop&w=800&q=80`,
                            downloadUrl: `${url}?auto=format&fit=crop&w=1600&q=100`
                        };
                    });
                    setImages(mockImages);
                    setLoading(false);
                    onImagesLoaded && onImagesLoaded(mockImages);
                }, 800);
            }
        };

        fetchImages();
    }, [link, seed, hasServiceAccount]);

    const openLightbox = (index: number) => {
        setCurrentImageIndex(index);
        setLightboxOpen(true);
    };

    // FILTER LOGIC
    const displayImages = React.useMemo(() => {
        if (!filterMode || filterMode === 'all') return images;
        if (filterMode === 'liked') return images.filter(img => likedIds?.includes(img.id));
        if (filterMode === 'selected') return images.filter(img => selectedIds.includes(img.id));
        if (filterMode === 'downloaded') return images.filter(img => downloadedIds?.includes(img.id));
        return images;
    }, [images, filterMode, likedIds, selectedIds, downloadedIds]);

    if (!link) {
        return (
            <div className="flex flex-col items-center justify-center h-64 bg-gray-50 dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
                <span className="text-4xl mb-2">📂</span>
                <p className="text-gray-500 dark:text-gray-400">Chưa có liên kết Google Drive</p>
                <p className="text-xs text-gray-400 mt-1">Vui lòng cập nhật link trong phần "Bàn giao sản phẩm"</p>
            </div>
        );
    }

    if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-accent"></div></div>;

    if (error) return <div className="flex flex-col items-center justify-center h-64 bg-red-50 text-red-600 p-4 border border-red-200 rounded-lg text-center"><p className="font-bold">Lỗi tải ảnh</p><p className="text-sm">{error}</p></div>;

    if (displayImages.length === 0 && images.length > 0) {
        return (
            <div className="flex flex-col items-center justify-center h-48 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200">
                <p className="text-gray-500">Không có ảnh nào trong mục này</p>
            </div>
        );
    }

    const rowHeight = { S: 120, M: 200, L: 300, XL: 420 }[viewSize];

    return (
        <>
            {/* Size selector */}
            <div className="flex items-center justify-end gap-1 mb-3">
                <span className="text-xs text-gray-400 mr-1">Cỡ ảnh:</span>
                {(['S', 'M', 'L', 'XL'] as const).map(size => (
                    <button
                        key={size}
                        onClick={() => setViewSize(size)}
                        className={`px-2 py-0.5 text-xs font-bold rounded transition-all ${viewSize === size
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200'
                            }`}
                    >
                        {size}
                    </button>
                ))}
            </div>
            <div className="flex flex-wrap gap-3">
                {displayImages.map((img, index) => {
                    const selectionCount = selectedIds.filter(id => id === img.id).length;
                    const isSelected = selectionCount > 0;
                    const hasNote = notes[img.id] && notes[img.id].trim().length > 0;
                    const isLiked = likedIds?.includes(img.id);
                    const isDownloaded = downloadedIds?.includes(img.id);

                    return (
                        <div key={img.id} className="relative group flex flex-col" style={{ height: rowHeight }}>
                            <div
                                className={`
                                    relative h-full rounded-lg overflow-hidden border-2 transition-all cursor-pointer bg-gray-100 dark:bg-gray-800
                                    ${isSelected
                                        ? (hasNote
                                            ? 'border-yellow-500 ring-2 ring-yellow-200 shadow-lg'
                                            : 'border-blue-500 ring-2 ring-blue-200 shadow-lg')
                                        : 'border-transparent hover:border-gray-300'}
                                `}
                                onClick={() => {
                                    if (mode === 'print_count' && onIncrement) {
                                        onIncrement(img);
                                    } else {
                                        openLightbox(index);
                                    }
                                }}
                            >
                                <img
                                    src={img.url}
                                    alt={img.name}
                                    className="h-full w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                                    referrerPolicy="no-referrer"
                                    loading="lazy"
                                />

                                {/* Hover Gradient */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                                {/* HEART ICON (Like) - Top Left */}
                                {onToggleLike && (
                                    <div
                                        className={`absolute top-2 left-2 z-10 ${readOnlyLikes ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!readOnlyLikes) {
                                                onToggleLike(img);
                                            }
                                        }}
                                        title={readOnlyLikes ? "Chỉ khách hàng mới được thả tim" : "Yêu thích"}
                                    >
                                        <div className={`
                                            w-8 h-8 rounded-full flex items-center justify-center border shadow-sm transition-all backdrop-blur-sm
                                            ${isLiked
                                                ? 'bg-rose-50 border-rose-200 text-rose-500 hover:scale-110'
                                                : 'bg-white/60 border-white/50 text-gray-400 hover:text-rose-400'}
                                            ${!readOnlyLikes && 'hover:bg-white cursor-pointer'}
                                        `}>
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                                                <path d="M9.653 16.915l-.005-.003-.019-.01a20.759 20.759 0 01-1.16-1.1c-1.077-1.09-2.584-2.73-3.926-4.48-1.4-1.826-2.253-3.692-2.253-5.264 0-2.31 1.62-4.106 3.97-4.106 1.393 0 2.628.71 3.328 1.83.7-1.12 1.936-1.83 3.329-1.83 2.35 0 3.97 1.796 3.97 4.106 0 1.573-.853 3.44-2.253 5.265-1.343 1.75-2.85 3.39-3.927 4.48-.387.394-.787.794-1.16 1.101-.01.008-.018.016-.026.023l-.005.004a.75.75 0 01-1.033 0z" />
                                            </svg>
                                        </div>
                                    </div>
                                )}

                                {/* DOWNLOAD INDICATOR - Bottom Right */}
                                {isDownloaded && (
                                    <div className="absolute bottom-2 right-2 z-10 pointer-events-none">
                                        <div className="bg-green-500/80 text-white text-[10px] px-1.5 py-0.5 rounded-full backdrop-blur-sm border border-white/20 flex items-center gap-1">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                                <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.295 8.235a.75.75 0 10-1.09 1.03l4.25 4.5a.75.75 0 001.09 0l4.25-4.5a.75.75 0 00-1.09-1.03l-2.955 3.129V2.75z" />
                                                <path d="M3.5 12.75a.75.75 0 00-1.5 0v2.5A2.75 2.75 0 004.75 18h10.5A2.75 2.75 0 0018 15.25v-2.5a.75.75 0 00-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5z" />
                                            </svg>
                                            <span className="hidden sm:inline">Đã tải</span>
                                        </div>
                                    </div>
                                )}

                                {/* Selection Checkbox / Count Badge - Top Right */}
                                <div
                                    className="absolute top-2 right-2 z-10"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (mode === 'selection') {
                                            onToggleSelect(img);
                                        } else if (mode === 'print_count' && onIncrement) {
                                            onIncrement(img);
                                        }
                                    }}
                                >
                                    <div className={`
                                        w-8 h-8 rounded-full flex items-center justify-center border-2 shadow-md transition-all cursor-pointer backdrop-blur-sm
                                        ${isSelected
                                            ? 'bg-blue-600 border-blue-600 text-white scale-110'
                                            : 'bg-white/60 border-white hover:bg-white text-gray-500 hover:text-blue-600'}
                                    `}>
                                        {mode === 'print_count' ? (
                                            <span className="font-bold text-sm">{selectionCount}</span>
                                        ) : (
                                            isSelected ? (
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                                            ) : (
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                                            )
                                        )}
                                    </div>
                                </div>

                                {/* Decrement Button for Print Count Mode */}
                                {mode === 'print_count' && (printCounts[img.id] || 0) > 0 && onDecrement && (
                                    <div
                                        className="absolute top-2 right-12 z-10 animate-fade-in"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onDecrement(img);
                                        }}
                                    >
                                        <div className="w-8 h-8 rounded-full bg-red-100 hover:bg-red-200 border-2 border-red-300 text-red-600 flex items-center justify-center shadow-md cursor-pointer transition-colors">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M20 12H4" />
                                            </svg>
                                        </div>
                                    </div>
                                )}

                                <div className="absolute bottom-0 inset-x-0 text-white text-[10px] p-2 truncate text-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                                    {img.name}
                                </div>
                            </div>

                            {/* Notes Input - Prioritized Display */}
                            {showNotesInput && isSelected && (
                                <div className="mt-2 relative z-10">
                                    <textarea
                                        placeholder="Ghi chú chỉnh sửa..."
                                        value={notes[img.id] || ''}
                                        onChange={(e) => onNoteChange && onNoteChange(img.id, e.target.value)}
                                        onClick={(e) => e.stopPropagation()}
                                        className={`
                                            w-full text-xs rounded border p-1.5 focus:ring-2 focus:ring-blue-500 min-h-[40px] resize-y shadow-sm
                                            dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600
                                            ${notes[img.id] ? 'bg-yellow-50 border-yellow-300' : 'border-gray-300'}
                                        `}
                                    />
                                    {/* Helper tooltip/icon if note exists */}
                                    {notes[img.id] && (
                                        <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <Lightbox
                images={images}
                initialIndex={currentImageIndex}
                isOpen={lightboxOpen}
                onClose={() => setLightboxOpen(false)}
                selectedIds={selectedIds}
                onToggleSelect={(id) => {
                    const img = images.find(i => i.id === id);
                    if (img) onToggleSelect(img);
                }}
            />
        </>
    );
};

export default MockDriveGallery;
