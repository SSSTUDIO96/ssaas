
import React, { useState, useMemo } from 'react';
import { useInventory } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { InventoryItem } from '../../types';

import { LinkIcon, SparklesIcon, XMarkIcon, FunnelIcon, MagnifyingGlassIcon, ChevronLeftIcon } from '../contracts/components/shared/Icons';

interface CustomerCostumeGalleryProps {
    onBack: () => void;
}

const CustomerCostumeGallery: React.FC<CustomerCostumeGalleryProps> = ({ onBack }) => {
    const { inventoryItems } = useInventory();
    const { user } = useAuth();

    // Check if user is a customer to potentially hide sensitive info (though price is usually public)
    const isCustomer = user?.team === 'Khách hàng';

    // State
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('Váy Cưới');

    const [showFilters, setShowFilters] = useState(false);

    // Filter States
    const [filterColor, setFilterColor] = useState('');
    const [filterDesign, setFilterDesign] = useState('');
    const [filterNewArrival, setFilterNewArrival] = useState(false);
    const [filterBrandNew, setFilterBrandNew] = useState(false); // Mới 100%

    const categories = ['Váy Cưới', 'Vest Nam', 'Áo Dài', 'Phụ Kiện'];

    // Get available options for filters based on current items
    const { colors, designs } = useMemo(() => {
        const uniqueColors = new Set<string>();
        const uniqueDesigns = new Set<string>();

        inventoryItems.forEach(item => {
            if (item.details.color) uniqueColors.add(item.details.color);
            if (item.details.design) uniqueDesigns.add(item.details.design);
        });

        return {
            colors: Array.from(uniqueColors).sort(),
            designs: Array.from(uniqueDesigns).sort()
        };
    }, [inventoryItems]);

    const filteredItems = useMemo(() => {
        let items = inventoryItems.filter(item => {
            // Must have active variants
            if (item.variants.every(v => v.status === 'Loại bỏ')) return false;

            // Category Filter
            let matchCategory = false;
            if (activeCategory === 'Váy Cưới') matchCategory = item.subCategory === 'Váy';
            else if (activeCategory === 'Vest Nam') matchCategory = item.subCategory === 'Vest';
            else if (activeCategory === 'Áo Dài') matchCategory = item.subCategory === 'Áo dài';
            else if (activeCategory === 'Phụ Kiện') matchCategory = item.category === 'Phụ kiện';

            if (!matchCategory) return false;

            // Search
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                if (!item.name.toLowerCase().includes(term) && !item.id.toLowerCase().includes(term)) return false;
            }

            // Advanced Filters
            if (filterColor && item.details.color !== filterColor) return false;
            if (filterDesign && item.details.design !== filterDesign) return false;
            // SAFE ACCESS for usageHistory
            if (filterBrandNew && (item.usageHistory?.past || []).length > 0) return false; // Mới 100% = Chưa ai dùng

            return true;
        });

        // "Hàng mới về" Sorting (Sort by ID desc assuming newer items have higher ID or created later)
        if (filterNewArrival) {
            items = items.sort((a, b) => b.id.localeCompare(a.id));
        }

        return items;
    }, [inventoryItems, activeCategory, searchTerm, filterColor, filterDesign, filterBrandNew, filterNewArrival]);

    const resetFilters = () => {
        setFilterColor('');
        setFilterDesign('');
        setFilterNewArrival(false);
        setFilterBrandNew(false);
    };

    const hasActiveFilters = filterColor || filterDesign || filterNewArrival || filterBrandNew;




    return (
        <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-800 animate-fade-in">


            {/* Header */}
            <div className="bg-white shadow-sm sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                            <ChevronLeftIcon className="h-6 w-6 text-gray-600" />
                        </button>
                        <h2 className="text-lg md:text-xl font-bold text-gray-800">Kho Trang Phục</h2>
                    </div>
                </div>

                {/* Tabs & Search & Filter Button */}
                <div className="border-t border-gray-100 bg-white pb-3">
                    <div className="max-w-7xl mx-auto px-4 pt-3 flex flex-col gap-3">
                        {/* Categories */}
                        <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setActiveCategory(cat)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-bold whitespace-nowrap transition-colors border ${activeCategory === cat
                                        ? 'bg-gray-900 text-white border-gray-900'
                                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>

                        {/* Search & Filter Trigger */}
                        <div className="flex gap-2">
                            <div className="relative flex-grow">
                                <input
                                    type="text"
                                    placeholder="Tìm theo tên hoặc mã..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-[var(--color-accent-500)] outline-none text-sm transition-all"
                                />
                                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
                            </div>
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className={`px-3 py-2 rounded-lg border flex items-center gap-2 transition-colors ${showFilters || hasActiveFilters ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                <FunnelIcon className="h-5 w-5" />
                                <span className="text-sm font-medium hidden md:inline">Bộ lọc</span>
                                {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-blue-600"></span>}
                            </button>
                        </div>

                        {/* Filter Panel */}
                        {showFilters && (
                            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 animate-fade-in-up">
                                <div className="flex justify-between items-center mb-3">
                                    <h4 className="text-sm font-bold text-gray-700">Bộ lọc tìm kiếm</h4>
                                    <button onClick={resetFilters} className="text-xs text-blue-600 hover:underline">Đặt lại</button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 mb-1">Màu sắc</label>
                                        <select value={filterColor} onChange={e => setFilterColor(e.target.value)} className="w-full p-2 text-sm border rounded-md">
                                            <option value="">Tất cả</option>
                                            {colors.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-500 mb-1">Kiểu dáng</label>
                                        <select value={filterDesign} onChange={e => setFilterDesign(e.target.value)} className="w-full p-2 text-sm border rounded-md">
                                            <option value="">Tất cả</option>
                                            {designs.map(d => <option key={d} value={d}>{d}</option>)}
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-2 justify-center">
                                        <label className="flex items-center space-x-2 cursor-pointer">
                                            <input type="checkbox" checked={filterNewArrival} onChange={e => setFilterNewArrival(e.target.checked)} className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500" />
                                            <span className="text-sm text-gray-700">Hàng mới về (New)</span>
                                        </label>
                                        <label className="flex items-center space-x-2 cursor-pointer">
                                            <input type="checkbox" checked={filterBrandNew} onChange={e => setFilterBrandNew(e.target.checked)} className="h-4 w-4 rounded text-green-600 focus:ring-green-500" />
                                            <span className="text-sm text-gray-700">Mới 100% (Chưa sử dụng)</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Grid */}
            <div className="flex-grow p-4 md:p-6 max-w-7xl mx-auto w-full">
                {filteredItems.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                        {filteredItems.map(item => {
                            // SAFE ACCESS
                            const isBrandNew = (item.usageHistory?.past || []).length === 0;
                            const isNewArrival = item.id.includes('25') || Math.random() > 0.8;

                            return (
                                <div
                                    key={item.id}
                                    className="bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden cursor-pointer group flex flex-col"
                                    onClick={() => window.location.href = '?item_code=' + item.id}
                                >
                                    {/* Updated Aspect Ratio to 2:3 (Portrait) */}
                                    <div className="aspect-[2/3] bg-gray-200 relative overflow-hidden">
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                            loading="lazy"
                                        />
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>

                                        {/* Badges */}
                                        <div className="absolute top-2 left-2 flex flex-col gap-1">
                                            {isNewArrival && <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">NEW</span>}
                                            {isBrandNew && <span className="bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">MỚI 100%</span>}
                                        </div>
                                    </div>
                                    <div className="p-3 flex flex-col flex-grow">
                                        <h4 className="font-bold text-gray-800 text-sm line-clamp-2 mb-1">{item.name}</h4>
                                        <p className="text-xs text-gray-500 font-mono mb-2">{item.id}</p>

                                        <div className="mt-auto flex justify-between items-center">
                                            {/* Hide Price for Customers if needed, but usually showed in gallery */}
                                            <span className="text-xs font-bold text-[var(--color-accent-600)] bg-[var(--color-accent-50)] px-2 py-0.5 rounded">
                                                {item.rentalPrice.toLocaleString('vi-VN')} đ
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                        <FunnelIcon className="h-16 w-16 mb-4 opacity-20" />
                        <p>Không tìm thấy sản phẩm nào phù hợp.</p>
                        <button onClick={resetFilters} className="mt-4 text-blue-600 font-medium hover:underline">Xóa bộ lọc</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerCostumeGallery;
