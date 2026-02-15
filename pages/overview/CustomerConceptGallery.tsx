
import React, { useState, useMemo, useEffect } from 'react';
import { useContracts, useSettings } from '../../contexts/AppContext';
import { GalleryAlbum, ComboCategory, ConceptStyle } from '../../types';
import { COMBO_CATEGORIES, CONCEPT_STYLES } from '../../constants';
import { ChevronLeftIcon, MagnifyingGlassIcon, AdjustmentsHorizontalIcon } from '@heroicons/react/24/outline';
import { AlbumDetailModal } from './landing/LandingModals';

interface CustomerConceptGalleryProps {
    onBack: () => void;
}

// Reusing AlbumCard component logic locally to handle onClick
const AlbumCard: React.FC<{ album: GalleryAlbum; onClick: () => void }> = ({ album, onClick }) => {
    // LOGIC FIX: Hiển thị tên Style tùy chỉnh nếu style là 'Khác'
    const styleLabel = album.style === 'Khác' ? (album.customStyle || 'Khác') : album.style;
    const displayImage = album.coverImage || album.images[0] || 'https://via.placeholder.com/400x600?text=No+Image';

    return (
        <div className="group cursor-pointer break-inside-avoid mb-6" onClick={onClick}>
            <div className="relative rounded-2xl overflow-hidden shadow-md aspect-[2/3] bg-gray-100">
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors z-10 duration-300"></div>
                <img
                    src={displayImage}
                    alt={album.name}
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                />
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-20">
                    <h4 className="text-white font-bold text-sm truncate">{album.name}</h4>
                    <div className="flex gap-1 mt-1">
                        <span className="text-[9px] text-gray-300 bg-white/20 backdrop-blur px-2 py-0.5 rounded w-fit">{album.images.length} ảnh</span>
                    </div>
                    {album.description && (
                        <p className="text-gray-300 text-xs mt-1 line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">{album.description}</p>
                    )}
                </div>

                <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1">
                    {styleLabel && (
                        <span className="bg-pink-600/90 backdrop-blur text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                            {styleLabel}
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
};

const CustomerConceptGallery: React.FC<CustomerConceptGalleryProps> = ({ onBack }) => {
    const { galleryAlbums } = useContracts();
    const { serviceCategories, hiddenServiceCategories } = useSettings();

    // Dynamic Categories
    const visibleCategories = useMemo(() => {
        return serviceCategories.filter(c => !hiddenServiceCategories.includes(c));
    }, [serviceCategories, hiddenServiceCategories]);

    // State
    const [activeCategory, setActiveCategory] = useState<string>('Tất cả');
    const [activeStyle, setActiveStyle] = useState<string>('Tất cả');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedAlbum, setSelectedAlbum] = useState<GalleryAlbum | null>(null);

    // Auto-reset filter if active category is hidden
    useEffect(() => {
        // If active category is not 'Tất cả' and not in visible list, reset to 'Tất cả'
        if (activeCategory !== 'Tất cả' && !visibleCategories.includes(activeCategory)) {
            setActiveCategory('Tất cả');
        }
    }, [visibleCategories, activeCategory]);

    // Extract available styles based on current category selection to avoid empty filters
    // LOGIC FIX: Lấy cả customStyle vào danh sách bộ lọc
    const availableStyles = useMemo(() => {
        const styles = new Set<string>();

        // Only collect styles from albums that match the current category filter
        const relevantAlbums = galleryAlbums.filter(album => {
            if (album.status !== 'published') return false;
            if (activeCategory !== 'Tất cả' && album.category !== activeCategory) return false;
            return true;
        });

        relevantAlbums.forEach(album => {
            // Nếu style là 'Khác', lấy customStyle làm key cho bộ lọc
            const s = album.style === 'Khác' ? album.customStyle : album.style;
            if (s) styles.add(s);
        });

        return ['Tất cả', ...Array.from(styles).sort()];
    }, [galleryAlbums, activeCategory]);

    // Filter Logic
    const filteredAlbums = useMemo(() => {
        return galleryAlbums.filter(album => {
            // Only show published albums
            if (album.status !== 'published') return false;

            // Category Filter
            if (activeCategory !== 'Tất cả' && album.category !== activeCategory) return false;

            // Style Filter
            if (activeStyle !== 'Tất cả') {
                // So sánh với customStyle nếu style gốc là 'Khác'
                const currentStyle = album.style === 'Khác' ? album.customStyle : album.style;
                if (currentStyle !== activeStyle) return false;
            }

            // Search Filter
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                return album.name.toLowerCase().includes(term) ||
                    (album.conceptCode && album.conceptCode.toLowerCase().includes(term)) ||
                    (album.description && album.description.toLowerCase().includes(term));
            }

            return true;
        }).sort((a, b) => {
            return -1; // Default sort new to old or rely on ID order
        });
    }, [galleryAlbums, activeCategory, activeStyle, searchTerm]);

    const categories = ['Tất cả', ...visibleCategories];

    // Handle Category Click - Reset style filter to ensure valid state
    const handleCategoryClick = (cat: string) => {
        setActiveCategory(cat);
        setActiveStyle('Tất cả');
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-800 animate-fade-in">
            {/* UPDATED: Album Detail Modal instead of Slideshow */}
            {selectedAlbum && (
                <AlbumDetailModal
                    isOpen={!!selectedAlbum}
                    onClose={() => setSelectedAlbum(null)}
                    album={selectedAlbum}
                />
            )}

            {/* Header */}
            <div className="bg-white shadow-sm sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                            <ChevronLeftIcon className="h-6 w-6 text-gray-600" />
                        </button>
                        <h2 className="text-lg md:text-xl font-bold text-gray-800">Thư viện Concept & Ý tưởng</h2>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="border-t border-gray-100 bg-white pb-3">
                    <div className="max-w-7xl mx-auto px-4 pt-3 flex flex-col gap-3">
                        {/* Categories */}
                        <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => handleCategoryClick(cat)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-bold whitespace-nowrap transition-colors border ${activeCategory === cat
                                        ? 'bg-gray-900 text-white border-gray-900'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        {/* Style Filter & Search Row */}
                        <div className="flex flex-col md:flex-row gap-3">
                            {/* Style Filter */}
                            {availableStyles.length > 0 && (
                                <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar md:pb-0 border-r border-gray-100 pr-3">
                                    <span className="text-xs font-bold text-gray-400 uppercase whitespace-nowrap">Phong cách:</span>
                                    {availableStyles.map(style => (
                                        <button
                                            key={style}
                                            onClick={() => setActiveStyle(style)}
                                            className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${activeStyle === style
                                                ? 'bg-pink-600 text-white border-pink-600'
                                                : 'bg-white text-gray-500 border-gray-200 hover:bg-pink-50 hover:text-pink-600'
                                                }`}
                                        >
                                            {style}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Search */}
                            <div className="relative flex-grow min-w-[200px]">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm concept..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full pl-9 pr-4 py-1.5 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none text-sm transition-all"
                                />
                                <MagnifyingGlassIcon className="h-4 w-4 text-gray-400 absolute left-3 top-2" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Gallery Grid */}
            <div className="flex-grow p-4 md:p-6 max-w-7xl mx-auto w-full">
                {filteredAlbums.length > 0 ? (
                    <div className="columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
                        {filteredAlbums.map(album => (
                            <AlbumCard
                                key={album.id}
                                album={album}
                                onClick={() => setSelectedAlbum(album)} // Open Detail Modal
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                        <AdjustmentsHorizontalIcon className="h-16 w-16 mb-4 opacity-20" />
                        <p>Không tìm thấy concept nào phù hợp.</p>
                        <button onClick={() => { setActiveCategory('Tất cả'); setActiveStyle('Tất cả'); setSearchTerm(''); }} className="mt-4 text-blue-600 font-medium hover:underline">
                            Xóa bộ lọc
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerConceptGallery;
