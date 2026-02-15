import React, { useState, useMemo } from 'react';
import { Contract, InventoryItem, StudioEventDayDetails, SelectedItemCostume, CostumeRoleKey, ComboPackage, InventoryItemVariant } from '../../../types';
import { useInventory } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { XMarkIcon, HeartIcon, ShoppingBagIcon, ChevronDownIcon, FunnelIcon, GlobeAltIcon } from '../../contracts/components/shared/Icons';

interface CostumeGalleryModalProps {
    isOpen: boolean;
    onClose: () => void;
    contract: Contract;
    onSave: (updatedContract: Contract) => void;
}

type TabType = 'shoot' | 'engagement' | 'wedding';
type RoleType = 'bride' | 'groom' | 'bridesmaids' | 'groomsmen';

const ROLE_LABELS: Record<RoleType, string> = {
    bride: 'Cô Dâu',
    groom: 'Chú Rể',
    bridesmaids: 'Bê lễ Nữ',
    groomsmen: 'Bê lễ Nam'
};

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

// --- PRODUCT DETAIL MODAL (Redesigned - Immersive) ---
const CostumeDetailModal: React.FC<{
    item: InventoryItem;
    onClose: () => void;
    onSelect: () => void;
    isLiked: boolean;
    onToggleLike: () => void;
}> = ({ item, onClose, onSelect, isLiked, onToggleLike }) => {
    const { user } = useAuth();
    const [showInfo, setShowInfo] = useState(false);
    const variant = item.variants[0];
    const details = item.details || {};

    // Mock Usage Data
    const usageCount = (item.usageHistory?.past?.length || 0) + (item.usageHistory?.future?.length || 0);

    const isCustomer = user?.team === 'Khách hàng' || user?.title === 'Khách hàng';

    return (
        <div className="fixed inset-0 z-[70] bg-black flex flex-col animate-fade-in">
            {/* 1. IMMERSIVE IMAGE CONTAINER */}
            <div className={`relative w-full h-full transition-all duration-500 ${showInfo ? 'h-[40vh]' : 'h-full'}`} onClick={() => setShowInfo(false)}>
                <img
                    src={item.imageUrl || variant?.imageUrl || 'https://via.placeholder.com/600x800'}
                    alt={item.name}
                    className="w-full h-full object-contain bg-neutral-900"
                />

                {/* Top Controls - Always Visible & High Z-Index */}
                <div className="absolute top-4 right-4 flex gap-3 z-50">
                    <button onClick={(e) => { e.stopPropagation(); onToggleLike() }} className="p-3 bg-black/20 backdrop-blur-md rounded-full hover:bg-black/40 text-white transition-all">
                        <HeartIcon className={`h-6 w-6 ${isLiked ? 'text-red-500 fill-current' : ''}`} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                        className="p-3 bg-white/20 backdrop-blur-md rounded-full hover:bg-white/40 text-white transition-all transform hover:scale-105 active:scale-95"
                        title="Đóng xem chi tiết"
                    >
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                {/* "Show Info" Trigger - Only visible when info is hidden */}
                {!showInfo && (
                    <div className="absolute bottom-10 inset-x-0 flex justify-center pointer-events-none z-40">
                        <button
                            onClick={(e) => { e.stopPropagation(); setShowInfo(true); }}
                            className="pointer-events-auto px-6 py-2 bg-white/20 backdrop-blur-xl border border-white/30 rounded-full text-white font-medium text-sm hover:bg-white/30 transition-all flex items-center gap-2 shadow-lg"
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse"></span>
                            Hiện thông tin
                        </button>
                    </div>
                )}
            </div>

            {/* 2. INFO SHEET (Slide Up) */}
            <div className={`bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.2)] flex flex-col transition-all duration-500 absolute bottom-0 inset-x-0 overflow-hidden z-50 ${showInfo ? 'h-[65vh]' : 'h-0'}`}>

                {/* Handle Bar */}
                <div className="flex justify-center pt-3 pb-1 cursor-pointer" onClick={() => setShowInfo(false)}>
                    <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
                </div>

                <div className="flex-grow overflow-y-auto px-6 pb-24">
                    {/* Header */}
                    <div className="mt-2 mb-6">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 mb-2 uppercase tracking-wide">
                            {item.category}
                        </span>
                        <h2 className="text-2xl font-bold text-gray-900 font-serif leading-tight">{item.name}</h2>
                        <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
                            <span>{item.id}</span>
                            <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                            <span>Size: {item.variants.map(v => v.size).join(', ')}</span>
                        </p>
                    </div>

                    {/* Staff Area (Warning/Status) - HIDDEN FOR CUSTOMERS */}
                    {!isCustomer && (
                        <div className="mb-6 p-4 bg-gray-50 border border-gray-100 rounded-xl relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                            <h4 className="text-xs font-bold text-blue-700 flex items-center gap-1 mb-2">
                                <span className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center">i</span>
                                Khu vực nhân viên
                            </h4>
                            <p className="text-xs text-gray-500 italic">Không có hợp đồng nào đang xử lý với mẫu đồ này.</p>
                            <div className="flex gap-2 mt-3 opacity-50 group-hover:opacity-100 transition-opacity">
                                <button className="text-[10px] px-2 py-1 border border-red-200 text-red-600 rounded bg-white">Báo Mất / Hủy</button>
                                <button className="text-[10px] px-2 py-1 border border-blue-200 text-blue-600 rounded bg-white">Cập nhật kho</button>
                            </div>
                        </div>
                    )}

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="p-4 bg-green-50 rounded-xl border border-green-100 text-center">
                            <p className="text-xs text-green-600 font-bold uppercase mb-1">Giá thuê lẻ</p>
                            <p className="text-lg font-bold text-green-800">{formatCurrency(item.rentalPrice)}</p>
                        </div>
                        <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 text-center">
                            <p className="text-xs text-purple-600 font-bold uppercase mb-1">Đã sử dụng</p>
                            <p className="text-lg font-bold text-purple-800">{usageCount} <span className="text-xs font-normal">lượt</span></p>
                        </div>
                    </div>

                    {/* Detailed Specs */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-sm font-bold text-gray-800">Thông tin chi tiết</h4>
                        </div>

                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden text-sm">
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Phân loại</span>
                                <span className="p-3 font-semibold text-gray-800">{item.subCategory || item.category}</span>
                            </div>
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Nguồn gốc</span>
                                <span className="p-3 text-gray-800">{details.origin === 'domestic' ? 'Việt Nam' : 'Nhập khẩu'}</span>
                            </div>
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Màu sắc</span>
                                <span className="p-3 text-gray-800">{details.color || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Chất liệu</span>
                                <span className="p-3 text-gray-800">{details.material || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Thiết kế</span>
                                <span className="p-3 text-gray-800">{details.design || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Chiều cao gợi ý</span>
                                <span className="p-3 text-gray-800">{item.suggestedHeight || '---'}</span>
                            </div>
                            <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Cân nặng gợi ý</span>
                                <span className="p-3 text-gray-800">{item.suggestedWeight || '---'}</span>
                            </div>
                            {/* LINK REVIEW */}
                            {(details as any).linkReview && (
                                <div className="grid grid-cols-[120px_1fr] border-b border-gray-50 last:border-0 pl-1">
                                    <span className="p-3 text-gray-500 font-medium bg-gray-50/50">Link Review</span>
                                    <div className="p-3">
                                        <a
                                            href={(details as any).linkReview}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-blue-600 hover:underline flex items-center gap-1 font-medium"
                                        >
                                            <GlobeAltIcon className="h-4 w-4" />
                                            Xem video/bài viết
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer Actions (Floating) */}
                <div className="absolute bottom-0 inset-x-0 p-4 bg-white border-t border-gray-100 flex justify-between items-center z-10 w-full shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
                    <div className="text-xs text-gray-500">
                        Trạng thái: <span className="font-bold text-green-600">Sẵn sàng</span>
                    </div>
                    <button
                        onClick={onSelect}
                        className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center gap-2"
                    >
                        <span>+</span> Thêm vào HĐ
                    </button>
                </div>
            </div>
        </div>
    );
};

const CostumeGalleryModal: React.FC<CostumeGalleryModalProps> = ({ isOpen, onClose, contract, onSave }) => {
    const { inventoryItems } = useInventory();

    // --- STATE ---
    const [viewMode, setViewMode] = useState<'gallery' | 'wishlist'>('gallery'); // NEW: View Mode
    const [activeTab, setActiveTab] = useState<TabType>('wedding');
    const [selectedConceptIndex, setSelectedConceptIndex] = useState<number>(0);
    const [activeRole, setActiveRole] = useState<RoleType>('bride');

    // Filters
    const [categoryFilter, setCategoryFilter] = useState<'all' | 'Váy cưới' | 'Vest' | 'Áo dài'>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);

    // Detailed Filters
    const [advColor, setAdvColor] = useState('');
    const [advDesign, setAdvDesign] = useState('');
    const [advHeight, setAdvHeight] = useState('');
    const [advWeight, setAdvWeight] = useState('');
    const [sortOption, setSortOption] = useState<'default' | 'usage_desc' | 'newest' | 'price_asc' | 'price_desc'>('default');

    // Selection Modal State
    const [selectedItemForSize, setSelectedItemForSize] = useState<InventoryItem | null>(null);
    const [selectedVariantId, setSelectedVariantId] = useState<string>('');
    const [selectedQuantity, setSelectedQuantity] = useState<number>(1);

    // Viewing State
    const [viewingItem, setViewingItem] = useState<InventoryItem | null>(null);

    const comboItem = contract.items.find(i => i.type === 'Gói Combo');
    const packageInfo = comboItem?.item as ComboPackage;
    const weddingDetails = comboItem?.studioWeddingDetails;
    const shootDayInfo = comboItem?.shootDayInfo;

    // Derived Logic for Limits & Quotas
    const limits = useMemo(() => {
        if (!packageInfo || !packageInfo.eventDays) return {};
        if (activeTab === 'engagement') return packageInfo.eventDays.engagement || {};
        if (activeTab === 'wedding') return packageInfo.eventDays.wedding || {};
        return {};
    }, [packageInfo, activeTab]);

    // Role Quota Calculation (NEW)
    const roleQuota = useMemo(() => {
        if (!limits) return null;
        if (activeTab === 'engagement') {
            if (activeRole === 'bridesmaids') return limits.bridesmaidsAoDai;
            if (activeRole === 'groomsmen') return limits.groomsmenAoDai;
            if (activeRole === 'bride') return limits.brideAoDai; // Assuming bride wears Ao Dai on engagement
            if (activeRole === 'groom') return limits.groomAoDai;
        }
        if (activeTab === 'wedding') {
            if (activeRole === 'bride') return limits.brideDress; // Or separate logic if Ao Dai needed
            if (activeRole === 'groom') return limits.groomSuit;
        }
        return null;
    }, [limits, activeTab, activeRole]);

    // Helper to get current day data
    const getCurrentDayData = () => {
        if (activeTab === 'shoot') return shootDayInfo;
        if (activeTab === 'engagement') return weddingDetails?.engagementDay;
        if (activeTab === 'wedding') return weddingDetails?.weddingDay;
        return null;
    };

    const currentDay = getCurrentDayData();
    const wishlist = (activeTab !== 'shoot' && currentDay && 'costumeWishlist' in currentDay)
        ? (currentDay as StudioEventDayDetails).costumeWishlist || []
        : [];

    const concepts = shootDayInfo?.concepts || [];

    // --- FILTER LOGIC ---
    const filteredItems = useMemo(() => {
        let result = inventoryItems.filter(item => {
            const itemNameLower = item.name.toLowerCase();
            const itemSubCatLower = (item.subCategory || '').toLowerCase();
            const filterLower = categoryFilter.toLowerCase();
            const activeRoleLower = activeRole.toLowerCase();

            // 1. STRICT Role Logic
            // Bride: "váy cưới", "áo dài cd", "áo dài cô dâu"
            // Groom: "vest", "áo dài cr", "áo dài nam", "áo dài chú rể"
            if (activeRole === 'bride') {
                const isWeddingDress = itemSubCatLower.includes('váy cưới') || itemNameLower.includes('váy cưới');
                const isAoDaiBride = (itemSubCatLower.includes('áo dài') || itemNameLower.includes('áo dài')) &&
                    (itemNameLower.includes('cô dâu') || itemNameLower.includes('cd') || itemSubCatLower.includes('cô dâu'));
                // Note: Some Ao Dai might just be "Ao dai" without gender. 
                // However, user requested STRICT separation.
                // Assuming "Áo dài CD" or "Áo dài Cô dâu" naming convention.
                // If item matches neither, exclude.
                if (!isWeddingDress && !isAoDaiBride && !itemNameLower.includes('váy')) return false;
            } else if (activeRole === 'groom') {
                const isVest = itemSubCatLower.includes('vest') || itemNameLower.includes('vest');
                const isAoDaiGroom = (itemSubCatLower.includes('áo dài') || itemNameLower.includes('áo dài')) &&
                    (itemNameLower.includes('chú rể') || itemNameLower.includes('cr') || itemNameLower.includes('nam') || itemSubCatLower.includes('chú rể'));
                if (!isVest && !isAoDaiGroom) return false;
            }

            // 2. Main Category Filter
            if (categoryFilter !== 'all') {
                const matchesSubCat = itemSubCatLower === filterLower;
                const matchesName = itemNameLower.includes(filterLower);
                if (!matchesSubCat && !matchesName) return false;
            }

            // 3. Search
            if (searchTerm && !itemNameLower.includes(searchTerm.toLowerCase())) return false;

            // 4. Must be Costume
            if (item.category !== 'Trang phục') return false;

            // 5. Advanced Filters
            if (advColor && (!item.details.color || !item.details.color.toLowerCase().includes(advColor.toLowerCase()))) return false;
            if (advDesign && (!item.details.design || !item.details.design.toLowerCase().includes(advDesign.toLowerCase()))) return false;
            if (advHeight && (!item.suggestedHeight || !item.suggestedHeight.toLowerCase().includes(advHeight.toLowerCase()))) return false;
            if (advWeight && (!item.suggestedWeight || !item.suggestedWeight.toLowerCase().includes(advWeight.toLowerCase()))) return false;

            return true;
        });

        // 6. Sorting
        if (sortOption === 'usage_desc') {
            result.sort((a, b) => (b.usageHistory.past.length + b.usageHistory.future.length) - (a.usageHistory.past.length + a.usageHistory.future.length));
        } else if (sortOption === 'price_asc') {
            result.sort((a, b) => a.rentalPrice - b.rentalPrice);
        } else if (sortOption === 'price_desc') {
            result.sort((a, b) => b.rentalPrice - a.rentalPrice);
        }

        return result;
    }, [inventoryItems, categoryFilter, searchTerm, activeRole, advColor, advDesign, advHeight, advWeight, sortOption]);

    // --- WISHLIST DATA ---
    const wishlistData = useMemo(() => {
        if (!weddingDetails) return { engagement: [], wedding: [] };

        const getItems = (ids: string[] = []) => ids.map(id => inventoryItems.find(i => i.id === id)).filter(Boolean) as InventoryItem[];

        return {
            engagement: getItems(weddingDetails.engagementDay.costumeWishlist),
            wedding: getItems(weddingDetails.weddingDay.costumeWishlist),
        };
    }, [weddingDetails, inventoryItems]);

    // --- ACTIONS ---

    const handleToggleWishlist = (itemId: string) => {
        if (activeTab === 'shoot' || !weddingDetails) return;

        const newWishlist = wishlist.includes(itemId)
            ? wishlist.filter(id => id !== itemId)
            : [...wishlist, itemId];

        const updatedContract = { ...contract };
        const targetItem = updatedContract.items.find(i => i.id === comboItem.id);

        if (targetItem && targetItem.studioWeddingDetails) {
            if (activeTab === 'engagement') {
                targetItem.studioWeddingDetails.engagementDay.costumeWishlist = newWishlist;
            } else if (activeTab === 'wedding') {
                targetItem.studioWeddingDetails.weddingDay.costumeWishlist = newWishlist;
            }
        }
        onSave(updatedContract);
    };

    const handleOpenSelectModal = (item: InventoryItem) => {
        setViewingItem(null);
        setSelectedItemForSize(item);
        setSelectedVariantId(item.variants[0]?.id || '');
        setSelectedQuantity(1);
    };

    const handleConfirmSelection = () => {
        if (!selectedItemForSize) return;
        const item = selectedItemForSize;
        const variant = item.variants.find(v => v.id === selectedVariantId) || item.variants[0];

        let finalPrice = 0;
        let note = "Trong gói";
        if (activeTab === 'shoot') note = `Concept ${selectedConceptIndex + 1} - Trong gói`;

        if (activeTab === 'shoot') {
            finalPrice = 0;
        } else if (activeTab === 'wedding') {
            const maxVal = limits.maxBrideDressValue || 0;
            if (activeRole === 'bride' && item.rentalPrice > maxVal) {
                const diff = item.rentalPrice - maxVal;
                finalPrice = diff;
                note = `Nằm ngoài gói (Phụ thu ${formatCurrency(diff)})`;
            } else {
                note = "Miễn phí (Trong gói)";
            }
        }

        const newSelection: SelectedItemCostume = {
            inventoryItemId: item.id,
            variantId: variant.id,
            name: item.name,
            size: variant.size,
            status: 'Chưa chuẩn bị',
            rentalPrice: finalPrice,
            source: note,
            quantity: selectedQuantity,
            selectedBy: 'customer',
            groupNote: note
        };

        const updatedContract = { ...contract };
        const targetItem = updatedContract.items.find(i => i.id === comboItem.id);

        if (targetItem) {
            if (activeTab === 'shoot') {
                if (targetItem.shootDayInfo && targetItem.shootDayInfo.concepts[selectedConceptIndex]) {
                    const concept = targetItem.shootDayInfo.concepts[selectedConceptIndex];
                    if (!concept.costumes) concept.costumes = {};
                    if (!concept.costumes[activeRole]) concept.costumes[activeRole] = { type: 'studio', items: [] };

                    concept.costumes[activeRole].items.push(newSelection);
                }
            } else {
                const details = targetItem.studioWeddingDetails;
                if (details) {
                    const day = activeTab === 'engagement' ? details.engagementDay : details.weddingDay;
                    if (!day.costumes[activeRole]) {
                        day.costumes[activeRole] = { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' };
                    }
                    day.costumes[activeRole].items.push(newSelection);
                }
            }
        }

        onSave(updatedContract);
        setSelectedItemForSize(null);
        alert("Đã thêm trang phục thành công!");
    };

    if (!isOpen || !comboItem) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-[60] flex justify-center items-center p-4">
            <div className="bg-white w-full max-w-6xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in relative">

                {/* 1. HEADER */}
                <div className="p-5 border-b flex justify-between items-center bg-gradient-to-r from-purple-50 to-pink-50 flex-shrink-0">
                    <div>
                        <h3 className="text-2xl font-bold text-gray-800 font-serif">
                            {viewMode === 'wishlist' ? 'DANH SÁCH YÊU THÍCH' : 'KHO TRANG PHỤC STUDIO'}
                        </h3>
                        <p className="text-sm text-gray-600">
                            {viewMode === 'wishlist' ? 'Các mẫu bạn đã quan tâm' : 'Chọn trang phục cho ngày trọng đại'}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setViewMode(viewMode === 'gallery' ? 'wishlist' : 'gallery')}
                            className={`p-2.5 rounded-full transition-all border ${viewMode === 'wishlist'
                                ? 'bg-pink-100 text-pink-600 border-pink-200'
                                : 'bg-white text-gray-400 border-gray-100 hover:text-pink-500 hover:bg-pink-50'}`}
                            title="Danh sách yêu thích"
                        >
                            <HeartIcon className={`h-6 w-6 ${viewMode === 'wishlist' ? 'fill-current' : ''}`} />
                        </button>
                        <button onClick={onClose} className="p-2 bg-white rounded-full shadow-sm hover:bg-gray-100 transition-colors">
                            <XMarkIcon className="h-6 w-6 text-gray-500" />
                        </button>
                    </div>
                </div>

                {/* --- WISHLIST VIEW --- */}
                {viewMode === 'wishlist' && (
                    <div className="flex-grow overflow-y-auto p-6 bg-gray-50">
                        {/* Engagement Section */}
                        <div className="mb-8">
                            <h4 className="flex items-center gap-2 font-bold text-purple-800 text-lg mb-4 border-b pb-2 border-purple-100">
                                <span className="w-2 h-8 bg-purple-600 rounded-full"></span>
                                Ngày Ăn Hỏi ({wishlistData.engagement.length})
                            </h4>
                            {wishlistData.engagement.length === 0 ? (
                                <p className="text-gray-400 italic text-sm pl-4">Chưa có sản phẩm yêu thích.</p>
                            ) : (
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                    {wishlistData.engagement.map(item => (
                                        <div key={item.id} className="bg-white rounded-lg p-2 border border-gray-100 shadow-sm cursor-pointer hover:shadow-md transition-all"
                                            onClick={() => { setViewMode('gallery'); setActiveTab('engagement'); setViewingItem(item); }}>
                                            <div className="aspect-[3/4] mb-2 overflow-hidden rounded">
                                                <img src={item.imageUrl || item.variants[0]?.imageUrl} className="w-full h-full object-cover" />
                                            </div>
                                            <p className="font-bold text-sm truncate">{item.name}</p>
                                            <p className="text-xs text-gray-500">{formatCurrency(item.rentalPrice)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Wedding Section */}
                        <div>
                            <h4 className="flex items-center gap-2 font-bold text-pink-800 text-lg mb-4 border-b pb-2 border-pink-100">
                                <span className="w-2 h-8 bg-pink-600 rounded-full"></span>
                                Ngày Cưới ({wishlistData.wedding.length})
                            </h4>
                            {wishlistData.wedding.length === 0 ? (
                                <p className="text-gray-400 italic text-sm pl-4">Chưa có sản phẩm yêu thích.</p>
                            ) : (
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                    {wishlistData.wedding.map(item => (
                                        <div key={item.id} className="bg-white rounded-lg p-2 border border-gray-100 shadow-sm cursor-pointer hover:shadow-md transition-all"
                                            onClick={() => { setViewMode('gallery'); setActiveTab('wedding'); setViewingItem(item); }}>
                                            <div className="aspect-[3/4] mb-2 overflow-hidden rounded">
                                                <img src={item.imageUrl || item.variants[0]?.imageUrl} className="w-full h-full object-cover" />
                                            </div>
                                            <p className="font-bold text-sm truncate">{item.name}</p>
                                            <p className="text-xs text-gray-500">{formatCurrency(item.rentalPrice)}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* --- GALLERY VIEW (Original) --- */}
                {viewMode === 'gallery' && (
                    <>
                        {/* 2. MAIN TABS (DAYS) */}
                        <div className="px-6 py-3 bg-white border-b flex gap-4 overflow-x-auto items-center shadow-sm z-10 flex-shrink-0">
                            {(['shoot', 'engagement', 'wedding'] as TabType[]).map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => { setActiveTab(tab); setActiveRole('bride'); }}
                                    className={`px-5 py-2 rounded-full font-bold text-sm transition-all whitespace-nowrap ${activeTab === tab
                                        ? 'bg-purple-600 text-white shadow-md'
                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                        }`}
                                >
                                    {tab === 'shoot' ? 'Ngày Chụp Studio' : tab === 'engagement' ? 'Ngày Ăn Hỏi' : 'Ngày Cưới'}
                                </button>
                            ))}
                        </div>

                        {/* 3. CONCEPT SELECTOR (Shoot Only) */}
                        {activeTab === 'shoot' && concepts.length > 0 && (
                            <div className="px-6 py-3 bg-purple-50 border-b flex gap-3 overflow-x-auto items-center flex-shrink-0">
                                <span className="text-xs font-bold text-purple-800 uppercase whitespace-nowrap">Chọn Concept:</span>
                                {concepts.map((concept, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => { setSelectedConceptIndex(idx); setActiveRole('bride'); }}
                                        className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all border ${selectedConceptIndex === idx
                                            ? 'bg-white text-purple-700 border-purple-500 shadow-sm'
                                            : 'bg-transparent text-gray-500 border-transparent hover:bg-white hover:text-gray-700'
                                            }`}
                                    >
                                        {`Concept ${idx + 1}`}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* 4. ROLE & FILTERS */}
                        <div className="px-6 py-3 bg-gray-50 border-b flex flex-col md:flex-row gap-4 justify-between items-start md:items-center flex-shrink-0">

                            {/* Role Buttons */}
                            <div className="w-full md:w-auto flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Chọn Vai Trò</span>
                                    {/* QUOTA DISPLAY */}
                                    {roleQuota !== null && roleQuota !== undefined && (
                                        <span className="text-[10px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                                            (Được chọn trong gói: {roleQuota} bộ)
                                        </span>
                                    )}
                                </div>
                                <div className="flex gap-2 overflow-x-auto pb-1">
                                    {(activeTab === 'shoot' || activeTab === 'wedding'
                                        ? ['bride', 'groom']
                                        : ['bride', 'groom', 'bridesmaids', 'groomsmen']
                                    ).map((role) => (
                                        <button
                                            key={role}
                                            onClick={() => setActiveRole(role as RoleType)}
                                            className={`px-4 py-1.5 rounded-lg text-sm font-semibold border transition-all ${activeRole === role
                                                ? 'bg-white border-purple-500 text-purple-700 shadow-sm'
                                                : 'bg-white border-gray-200 text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                                }`}
                                        >
                                            {ROLE_LABELS[role as RoleType]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Filter Tools */}
                            <div className="w-full md:w-auto flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Bộ lọc & Tìm kiếm</span>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <button
                                        onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
                                        className={`p-2 border rounded-lg hover:bg-white ${showAdvancedFilter ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-white border-gray-300 text-gray-500'}`}
                                        title="Bộ lọc nâng cao"
                                    >
                                        <FunnelIcon className="h-5 w-5" />
                                    </button>

                                    <div className="relative">
                                        <select
                                            value={sortOption}
                                            onChange={(e) => setSortOption(e.target.value as any)}
                                            className="p-2 pl-2 pr-8 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 appearance-none bg-white cursor-pointer"
                                        >
                                            <option value="default">Sắp xếp</option>
                                            <option value="usage_desc">Lượt dùng nhiều</option>
                                            <option value="price_asc">Giá tăng dần</option>
                                            <option value="price_desc">Giá giảm dần</option>
                                        </select>
                                        <ChevronDownIcon className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                                    </div>

                                    <select
                                        value={categoryFilter}
                                        onChange={(e) => setCategoryFilter(e.target.value as any)}
                                        className="p-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 bg-white"
                                    >
                                        <option value="all">Tất cả nhóm</option>
                                        <option value="Váy cưới">Váy Cưới</option>
                                        <option value="Vest">Vest</option>
                                        <option value="Áo dài">Áo Dài</option>
                                    </select>
                                    <input
                                        type="text"
                                        placeholder="Tìm mã, tên..."
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="p-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 w-32 md:w-40"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* 5. ADVANCED FILTER PANEL */}
                        {showAdvancedFilter && (
                            <div className="px-6 py-4 bg-white border-b border-gray-200 animate-slide-down shadow-inner flex-shrink-0">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500">Màu sắc</label>
                                        <input
                                            type="text"
                                            placeholder="VD: Trắng..."
                                            value={advColor}
                                            onChange={e => setAdvColor(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-purple-500 outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500">Kiểu thiết kế</label>
                                        <input
                                            type="text"
                                            placeholder="VD: Đuôi cá..."
                                            value={advDesign}
                                            onChange={e => setAdvDesign(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-purple-500 outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500">Chiều cao gợi ý</label>
                                        <input
                                            type="text"
                                            placeholder="VD: 1m60..."
                                            value={advHeight}
                                            onChange={e => setAdvHeight(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-purple-500 outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500">Cân nặng gợi ý</label>
                                        <input
                                            type="text"
                                            placeholder="VD: 50kg..."
                                            value={advWeight}
                                            onChange={e => setAdvWeight(e.target.value)}
                                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:border-purple-500 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* CONTENT GRID */}
                        <div className="flex-grow overflow-y-auto p-6 bg-gray-50/50">
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                {filteredItems.map(item => {
                                    const isLiked = wishlist.includes(item.id);
                                    if (!item.variants || item.variants.length === 0) return null;

                                    const showPrice = activeTab !== 'shoot';
                                    const maxVal = (activeTab === 'wedding' && activeRole === 'bride') ? (limits.maxBrideDressValue || 0) : 0;
                                    const isOverLimit = showPrice && maxVal > 0 && item.rentalPrice > maxVal;

                                    return (
                                        <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all group relative flex flex-col cursor-pointer" onClick={() => setViewingItem(item)}>
                                            <div className="aspect-[3/4] bg-gray-200 relative overflow-hidden">
                                                <img
                                                    src={item.imageUrl || item.variants[0]?.imageUrl || 'https://via.placeholder.com/300x400?text=No+Image'}
                                                    alt={item.name}
                                                    className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500"
                                                />
                                                {activeTab !== 'shoot' && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleToggleWishlist(item.id); }}
                                                        className="absolute top-3 right-3 p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-colors z-10"
                                                    >
                                                        <HeartIcon className={`h-5 w-5 ${isLiked ? 'text-red-500 fill-current' : 'text-gray-400'}`} />
                                                    </button>
                                                )}

                                                {showPrice && item.rentalPrice > 0 && (
                                                    <div className={`absolute top-3 left-3 px-2 py-1 backdrop-blur-sm rounded text-xs font-bold text-white ${isOverLimit ? 'bg-red-500/90' : 'bg-green-600/90'}`}>
                                                        {isOverLimit ? `Ngoài gói (+${formatCurrency(item.rentalPrice - maxVal)})` : 'Trong gói (Miễn phí)'}
                                                    </div>
                                                )}
                                                {showPrice && (
                                                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8">
                                                        <p className="text-white text-sm font-bold">{formatCurrency(item.rentalPrice)} / lần</p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="p-4 flex flex-col flex-grow">
                                                <h4 className="font-bold text-gray-800 text-sm mb-1 truncate" title={item.name}>{item.name}</h4>
                                                <p className="text-xs text-gray-500 mb-3">{item.subCategory || item.category}</p>

                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleOpenSelectModal(item); }}
                                                    className="mt-auto w-full py-2 bg-purple-50 text-purple-700 font-bold text-sm rounded-lg hover:bg-purple-100 transition-colors flex items-center justify-center gap-2"
                                                >
                                                    <ShoppingBagIcon className="h-4 w-4" />
                                                    Chọn Mặc
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}

                                {filteredItems.length === 0 && (
                                    <div className="col-span-full h-60 flex flex-col items-center justify-center text-gray-400">
                                        <ShoppingBagIcon className="h-12 w-12 mb-3 opacity-20" />
                                        <p>Không tìm thấy trang phục phù hợp với bộ lọc.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                )}

                {/* DETAIL MODAL */}
                {viewingItem && (
                    <CostumeDetailModal
                        item={viewingItem}
                        onClose={() => setViewingItem(null)}
                        onSelect={() => handleOpenSelectModal(viewingItem)}
                        isLiked={wishlist.includes(viewingItem.id)}
                        onToggleLike={() => handleToggleWishlist(viewingItem.id)}
                    />
                )}

                {/* SIZE SELECTION MODAL */}
                {selectedItemForSize && (
                    <div className="absolute inset-0 z-50 bg-black/50 flex justify-center items-center p-4 animate-fade-in" onClick={() => setSelectedItemForSize(null)}>
                        <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
                            <h4 className="text-lg font-bold text-gray-800 mb-4">Chọn chi tiết</h4>

                            <div className="flex gap-4 mb-4">
                                <img
                                    src={selectedItemForSize.imageUrl || selectedItemForSize.variants[0]?.imageUrl}
                                    className="w-20 h-28 object-cover rounded-lg bg-gray-100"
                                />
                                <div>
                                    <p className="font-bold text-sm">{selectedItemForSize.name}</p>
                                    {activeTab === 'shoot' && (
                                        <p className="text-xs text-blue-600 font-bold">Concept {selectedConceptIndex + 1}</p>
                                    )}
                                    <p className="text-xs text-gray-500">{formatCurrency(selectedItemForSize.rentalPrice)}</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 mb-1">Kích thước</label>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedItemForSize.variants.map(v => (
                                            <button
                                                key={v.id}
                                                onClick={() => setSelectedVariantId(v.id)}
                                                className={`px-3 py-1 text-sm border rounded-md ${selectedVariantId === v.id
                                                    ? 'bg-purple-600 text-white border-purple-600'
                                                    : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
                                                    }`}
                                            >
                                                {v.size}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-600 mb-1">Số lượng</label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={selectedQuantity}
                                        onChange={e => setSelectedQuantity(parseInt(e.target.value) || 1)}
                                        className="w-full p-2 border rounded-md text-sm outline-none focus:ring-2 focus:ring-purple-500"
                                    />
                                </div>
                            </div>

                            <div className="mt-6 flex gap-3">
                                <button
                                    onClick={() => setSelectedItemForSize(null)}
                                    className="flex-1 py-2 text-sm font-bold text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleConfirmSelection}
                                    className="flex-1 py-2 text-sm font-bold text-white bg-purple-600 rounded-lg hover:bg-purple-700"
                                >
                                    Xác nhận
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CostumeGalleryModal;
