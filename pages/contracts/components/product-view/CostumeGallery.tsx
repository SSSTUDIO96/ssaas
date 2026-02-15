import React, { useState, useMemo } from 'react';
import { InventoryItem, ItemCategory } from '../../../../types';
import { HeartIcon, FunnelIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';

interface CostumeGalleryProps {
    items: InventoryItem[];
    contractId: string;
    zaloGroup: string;
    userRole: 'staff' | 'customer';
    onToggleLike: (itemId: string) => void;
    likedItemIds: string[]; // IDs liked by THIS contract
}

const CostumeGallery: React.FC<CostumeGalleryProps> = ({
    items,
    contractId,
    zaloGroup,
    userRole,
    onToggleLike,
    likedItemIds
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'All'>('Trang phục');
    const [selectedSubCategory, setSelectedSubCategory] = useState<string>('All');

    // Extract unique subcategories
    const subCategories = useMemo(() => {
        const subs = new Set<string>();
        items.forEach(item => {
            if (item.category === selectedCategory && item.subCategory) {
                subs.add(item.subCategory);
            }
        });
        return Array.from(subs);
    }, [items, selectedCategory]);

    // Filter Logic
    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.groupSku?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchCategory = selectedCategory === 'All' || item.category === selectedCategory;
            const matchSub = selectedSubCategory === 'All' || item.subCategory === selectedSubCategory;

            return matchSearch && matchCategory && matchSub;
        });
    }, [items, searchTerm, selectedCategory, selectedSubCategory]);

    return (
        <div className="space-y-4">
            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col md:flex-row gap-3 items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
                    {/* Category Filter */}
                    <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-md shrink-0">
                        {(['Trang phục', 'Phụ kiện'] as const).map(cat => (
                            <button
                                key={cat}
                                onClick={() => {
                                    setSelectedCategory(cat);
                                    setSelectedSubCategory('All');
                                }}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${selectedCategory === cat
                                        ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Sub Category Filter */}
                    <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-md shrink-0 overflow-x-auto max-w-[200px] md:max-w-xs custom-scrollbar">
                        <button
                            onClick={() => setSelectedSubCategory('All')}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${selectedSubCategory === 'All'
                                    ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                                }`}
                        >
                            Tất cả
                        </button>
                        {subCategories.map(sub => (
                            <button
                                key={sub}
                                onClick={() => setSelectedSubCategory(sub)}
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${selectedSubCategory === sub
                                        ? 'bg-white dark:bg-gray-600 text-blue-600 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                                    }`}
                            >
                                {sub}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Search */}
                <div className="relative w-full md:w-64">
                    <input
                        type="text"
                        placeholder="Tìm theo tên, mã..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 text-sm rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredItems.map(item => {
                    const isLiked = likedItemIds.includes(item.id);
                    const likeCount = item.likes?.length || 0;

                    // Privacy Logic for Tooltip
                    let likeTooltip = '';
                    if (userRole === 'staff' && item.likes && item.likes.length > 0) {
                        likeTooltip = 'Đã thích bởi:\n' + item.likes.map(l => `- ${l.zaloGroup || l.contractId}`).join('\n');
                    }

                    return (
                        <div key={item.id} className="group bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-all">
                            {/* Image */}
                            <div className="aspect-[3/4] relative bg-gray-100 overflow-hidden">
                                <img
                                    src={item.imageUrl}
                                    alt={item.name}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />

                                {/* Heart Button */}
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onToggleLike(item.id);
                                    }}
                                    title={likeTooltip}
                                    className="absolute top-2 right-2 p-2 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md transition-all active:scale-90 z-20"
                                >
                                    {isLiked ? (
                                        <HeartIconSolid className="w-6 h-6 text-rose-500 drop-shadow-sm" />
                                    ) : (
                                        <HeartIcon className="w-6 h-6 text-white drop-shadow-sm hover:text-rose-200" />
                                    )}
                                </button>

                                {/* Staff View: Count Badge */}
                                {likeCount > 0 && userRole === 'staff' && (
                                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-rose-500/80 backdrop-blur-sm text-white text-[10px] font-bold shadow-sm" title={likeTooltip}>
                                        {likeCount} ❤️
                                    </div>
                                )}

                                {/* Bottom Info */}
                                <div className="absolute bottom-0 inset-x-0 p-3 text-white">
                                    <h4 className="font-bold text-sm truncate" title={item.name}>{item.name}</h4>
                                    <div className="flex justify-between items-end mt-1">
                                        <span className="text-[10px] font-mono opacity-80 bg-black/30 px-1.5 py-0.5 rounded">
                                            {item.groupSku || item.id}
                                        </span>
                                        {/* Size Available Badge */}
                                        <div className="flex gap-1">
                                            {item.variants.slice(0, 3).map(v => (
                                                <span key={v.id} className="text-[10px] bg-white/20 px-1 rounded backdrop-blur-sm">
                                                    {v.size}
                                                </span>
                                            ))}
                                            {item.variants.length > 3 && <span className="text-[10px] bg-white/20 px-1 rounded backdrop-blur-sm">+</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {filteredItems.length === 0 && (
                <div className="flex flex-col items-center justify-center p-12 text-gray-500">
                    <FunnelIcon className="w-12 h-12 text-gray-300 mb-2" />
                    <p>Không tìm thấy trang phục nào phù hợp</p>
                </div>
            )}
        </div>
    );
};

export default CostumeGallery;
