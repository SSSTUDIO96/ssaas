import React, { useState, useMemo, useEffect } from 'react';
import { getVietnamDateString, getVietnamTimeLogString } from '../../../utils/dateUtils';
import { InventoryItem, InventoryItemStatus, InventoryItemVariant, Page, ProcessingItem } from '../../../types';
import InventoryItemDetailModal from './InventoryItemDetailModal';
import InventoryItemModal from './InventoryItemModal';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';
import { COSTUME_GROUPS, ACCESSORY_ITEMS } from '../../../constants';
import { XMarkIcon, ArchiveBoxIcon, ClockIcon, PrinterIcon, ArrowDownTrayIcon, ArrowPathIcon, ExclamationTriangleIcon, TrashIcon } from '../../contracts/components/shared/Icons';
import { UsageDetailListModal } from './UsageDetailListModal';
import { useContracts, useInventory } from '../../../contexts/AppContext';
import PrintInventoryLabelModal from './PrintInventoryLabelModal';
import BatchPrintLabelModal from './BatchPrintLabelModal';
import BulkDownloadModal from './BulkDownloadModal';
import JSZip from 'jszip';
import FileSaver from 'file-saver';
import { useAuth } from '../../../contexts/AuthContext';
import VariantOperationsModal from './VariantOperationsModal';
import InventoryItemPublicView from './InventoryItemPublicView';

const getStatusClass = (status: InventoryItemStatus) => {
    switch (status) {
        case 'Sẵn sàng': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border-green-200';
        case 'Đang thuê': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border-blue-200';
        case 'Chờ lấy': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border-yellow-200';
        case 'Bảo trì': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300 border-orange-200';
        case 'Loại bỏ': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border-red-200';
        case 'Chờ trả bù': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300 border-purple-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
}
const getPurposeBadge = (purpose: string) => {
    let colorClass = 'bg-gray-100 text-gray-800';
    if (purpose.includes('Studio')) colorClass = 'bg-blue-100 text-blue-800';
    else if (purpose.includes('Ăn hỏi')) colorClass = 'bg-pink-100 text-pink-800';
    else if (purpose.includes('Cưới')) colorClass = 'bg-red-100 text-red-800';
    else if (purpose.includes('Chụp mẫu')) colorClass = 'bg-purple-100 text-purple-800';

    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colorClass}`}>{purpose}</span>;
};
const getDisplayQuantityAndSize = (variants: InventoryItemVariant[]) => {
    const activeVariants = variants.filter(v => v.status !== 'Loại bỏ');
    const total = activeVariants.reduce((sum, v) => sum + v.quantity, 0);
    const bySize = activeVariants.reduce((acc, v) => {
        const size = v.size || 'N/A';
        acc[size] = (acc[size] || 0) + v.quantity;
        return acc;
    }, {} as Record<string, number>);

    const sizeStr = Object.entries(bySize).map(([size, qty]) => `${size}: ${qty}`).join(', ');
    return (<> <span>Tổng: {total}</span> {sizeStr && <span className="block text-xs text-app-secondary">({sizeStr})</span>} </>);
};
const getDisplayLocations = (variants: InventoryItemVariant[]) => {
    const locations = [...new Set(variants.filter(v => v.status !== 'Loại bỏ').map(v => v.location))];
    return locations.join(', ');
};

const StatusDetailModal: React.FC<{ isOpen: boolean; onClose: () => void; status: InventoryItemStatus; item: InventoryItem; processingItems: ProcessingItem[]; }> = ({ isOpen, onClose, status, item, processingItems }) => {
    if (!isOpen) return null;
    const variants = (item.variants || []).filter(v => v.status === status);
    const enrichedVariants = variants.map(v => {
        const now = new Date(); now.setHours(0, 0, 0, 0);
        const allUsages = [...(item.usageHistory?.future || []), ...(item.usageHistory?.past || [])];
        let usage = undefined;
        if (v.status === 'Đang thuê') {
            const activeUsages = allUsages.filter(u => { const start = new Date(u.startDate); const end = new Date(u.endDate); start.setHours(0, 0, 0, 0); end.setHours(23, 59, 59, 999); return u.variantId === v.id && start <= new Date() && end >= new Date(); });
            if (activeUsages.length > 0) { usage = activeUsages[0]; } else { const futureUsages = allUsages.filter(u => u.variantId === v.id && new Date(u.startDate) > now); if (futureUsages.length > 0) { futureUsages.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()); usage = futureUsages[0]; } if (!usage) { const pastUsages = allUsages.filter(u => u.variantId === v.id && new Date(u.endDate) < now); if (pastUsages.length > 0) { pastUsages.sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime()); usage = pastUsages[0]; } } }
        } else if (v.status === 'Chờ lấy') {
            const futureUsages = allUsages.filter(u => u.variantId === v.id && new Date(u.endDate) >= now); futureUsages.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()); usage = futureUsages[0];
        } else if (v.status === 'Chờ trả bù') { const pastUsages = allUsages.filter(u => u.variantId === v.id); pastUsages.sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime()); usage = pastUsages[0]; }
        const processing = processingItems.find(p => p.variantId === v.id && p.inventoryItemId === item.id);
        return { ...v, usage, processing };
    });
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[90] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className={`p-4 border-b border-app flex justify-between items-center rounded-t-lg ${getStatusClass(status)} bg-opacity-20`}>
                    <div><h3 className="text-lg font-bold flex items-center gap-2">Chi tiết trạng thái: <span className={`px-2 py-0.5 rounded-md text-sm border ${getStatusClass(status)}`}>{status === 'Đang thuê' ? 'Đang sử dụng' : status}</span></h3><p className="text-sm opacity-90 mt-1 font-medium">{item.name}</p></div>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6" /></button>
                </div>
                <div className="p-6 overflow-y-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-app-bg/50 text-xs uppercase text-app-secondary font-semibold">
                            <tr><th className="p-3 text-center">Vị trí</th><th className="p-3 text-center">SL & Size</th><th className="p-3">Thông tin Hợp đồng / Zalo</th><th className="p-3">Chi tiết ngày</th><th className="p-3 text-center">Tình trạng</th></tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {enrichedVariants.map((v, idx) => {
                                let dateStatus = ''; let dateStatusClass = '';
                                if (v.usage) { const now = new Date(); now.setHours(0, 0, 0, 0); const startDate = new Date(v.usage.startDate); const endDate = new Date(v.usage.endDate); if (status === 'Đang thuê') { if (endDate < now) { dateStatus = 'Trễ hạn trả'; dateStatusClass = 'text-red-600 font-bold'; } else if (startDate > now) { dateStatus = 'Lấy sớm'; dateStatusClass = 'text-yellow-600 font-bold'; } else { dateStatus = 'Trong hạn'; dateStatusClass = 'text-green-600'; } } }
                                return (
                                    <tr key={`${v.id}-${idx}`} className="hover:bg-app-hover">
                                        <td className="p-3"><div className="inline-flex items-center justify-center w-full gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600 font-mono font-bold"><ArchiveBoxIcon className="h-3.5 w-3.5 text-gray-500" />{v.location}</div></td>
                                        <td className="p-3 text-center"><span className="font-bold text-lg">{v.quantity}</span><span className="block text-xs text-app-secondary">Size: {v.size || 'N/A'}</span></td>
                                        <td className="p-3">{v.usage ? (<div><div className="font-bold text-blue-600 text-base">{v.usage.customerName}</div><div className="text-xs font-mono text-app-secondary mt-0.5">{v.usage.contractId}</div><div className="mt-1">{getPurposeBadge(v.usage.purpose)}</div></div>) : v.processing ? (<><div className="font-bold text-orange-600">Đang {v.processing.reason}</div>{v.processing.notes && <div className="text-xs italic text-app-secondary">{v.processing.notes}</div>}</>) : (<span className="italic text-gray-400">--</span>)}</td>
                                        <td className="p-3">{v.usage ? (<div className="text-xs space-y-1.5"><div className="flex justify-between gap-2"><span className="text-gray-500">Lấy đồ:</span> <strong>{new Date(v.usage.startDate).toLocaleDateString('vi-VN')}</strong></div>{v.usage.focusContext?.eventDate && (<div className="flex justify-between gap-2 bg-blue-50 px-1 rounded"><span className="text-blue-600 font-medium">Sử dụng:</span> <strong>{new Date(v.usage.focusContext.eventDate).toLocaleDateString('vi-VN')}</strong></div>)}<div className="flex justify-between gap-2"><span className="text-gray-500">Trả đồ:</span> <strong>{new Date(v.usage.endDate).toLocaleDateString('vi-VN')}</strong></div></div>) : v.processing ? (<div className="text-xs space-y-1"><div><span className="text-gray-500 w-16">Gửi đi:</span> <strong>{new Date(v.processing.startDate).toLocaleDateString('vi-VN')}</strong></div></div>) : (<span className="text-xs text-gray-400">--</span>)}</td>
                                        <td className="p-3 text-center text-xs">{v.usage ? (<span className={dateStatusClass}>{dateStatus}</span>) : v.processing ? 'Bảo trì' : '--'}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {enrichedVariants.length === 0 && <p className="text-center text-app-secondary p-4">Không có sản phẩm nào ở trạng thái này.</p>}
                </div>
                <div className="p-4 border-t border-app flex justify-end bg-app-bg/50 rounded-b-lg"><button onClick={onClose} className="px-5 py-2.5 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-md text-sm font-bold transition-colors text-gray-700 dark:text-gray-200">Đóng</button></div>
            </div>
        </div>
    );
}

interface ManagementProps {
    inventoryItems: InventoryItem[];
    processingItems: ProcessingItem[];
    onSaveItem: (item: InventoryItem) => void;
    onDeleteItem: (itemId: string) => void;
    setActivePage: (page: Page) => void;
    onReorder: (item: InventoryItem, variant: InventoryItemVariant) => void;
    readOnly?: boolean;
}

const Management: React.FC<ManagementProps> = ({ inventoryItems, processingItems, onSaveItem, onDeleteItem, setActivePage, onReorder, readOnly = false }) => {
    const { contracts } = useContracts();
    const { inventoryRedirect, setInventoryRedirect } = useInventory();
    const { user, checkPermission } = useAuth();

    const [detailItem, setDetailItem] = useState<InventoryItem | null>(null);
    const [lightboxItem, setLightboxItem] = useState<InventoryItem | null>(null);
    const [isItemModalOpen, setIsItemModalOpen] = useState(false);
    const [usageDetailModal, setUsageDetailModal] = useState<{ isOpen: boolean; type: 'past' | 'future'; item: InventoryItem | null }>({ isOpen: false, type: 'future', item: null });
    const [statusDetailModal, setStatusDetailModal] = useState<{ isOpen: boolean; status: InventoryItemStatus; item: InventoryItem } | null>(null);
    const [variantActionModal, setVariantActionModal] = useState<{ item: InventoryItem; variant: InventoryItemVariant } | null>(null);
    const [qrPreviewVariantId, setQrPreviewVariantId] = useState<string | null>(null); // NEW STATE for specific variant QR view

    const [isBatchPrintModalOpen, setIsBatchPrintModalOpen] = useState(false);
    const [itemsToBatchPrint, setItemsToBatchPrint] = useState<InventoryItem[] | undefined>(undefined);
    const [isBulkDownloadModalOpen, setIsBulkDownloadModalOpen] = useState(false);

    const [filters, setFilters] = useState({ name: '', status: '', minPrice: '', maxPrice: '', color: '', subCategory: '', itemType: '' });
    const [lostFilters, setLostFilters] = useState({ contract: '', itemCode: '', startDate: '', endDate: '' });

    // State for Lost Items View
    const [viewLostItems, setViewLostItems] = useState(false);
    // State for downloading
    const [isZipping, setIsZipping] = useState(false);

    // --- DYNAMIC TABS LOGIC ---
    const dynamicCategories = useMemo(() => {
        const defaultCats = ['Trang phục', 'Phụ kiện', 'Đạo cụ', 'Thiết bị', 'Vật tư'];
        const dataCats = Array.from(new Set(inventoryItems.map(i => i.category)));
        const merged = Array.from(new Set([...defaultCats, ...dataCats]));
        // Filter out 'Khác' if it's empty or handle it specially if needed, but usually we keep it.
        return merged;
    }, [inventoryItems]);

    const [activeTab, setActiveTab] = useState<string>(dynamicCategories[0] || 'Trang phục');
    // Update activeTab if categories change and current tab is invalid (auto-select first)
    useEffect(() => {
        if (!viewLostItems && dynamicCategories.length > 0 && !dynamicCategories.includes(activeTab)) {
            setActiveTab(dynamicCategories[0]);
        }
    }, [dynamicCategories, activeTab, viewLostItems]);

    // --- SUB-CATEGORY OPTIONS LOGIC ---
    const [subCategoryOptions, setSubCategoryOptions] = useState<string[]>([]);
    useEffect(() => {
        // Load default constants + custom from localStorage
        const customCostumes = JSON.parse(localStorage.getItem('custom_costume_map') || '{}');
        const customAccessories = JSON.parse(localStorage.getItem('custom_accessory_items') || '[]');

        let options: string[] = [];

        if (activeTab === 'Trang phục') {
            // Merge all groups from COSTUME_GROUPS
            Object.values(COSTUME_GROUPS).forEach(list => options.push(...list));
            // Merge custom groups
            Object.values(customCostumes).forEach((list: any) => options.push(...list));
        } else if (activeTab === 'Phụ kiện') {
            options = [...ACCESSORY_ITEMS, ...customAccessories];
        }

        // De-duplicate and filter 'Khác' if desired (though for filter we might keep it if old items use it, but user replaced it)
        // Keep unique sorted
        const unique = Array.from(new Set(options)).filter(x => x && x !== 'Khác').sort();
        setSubCategoryOptions(unique);
    }, [activeTab]);

    // Permissions
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']); // Sees Usage Count
    // Exclusive Director check (Bypassing the AuthContext helper which grants Vice Director access)
    const isDirector = user?.title === 'Giám Đốc';

    // --- ENHANCED METRICS (Per Variant) ---
    const getStats = (item: InventoryItem, variantId?: string) => {
        let relevantUsages = item.usageHistory?.past || [];

        // If variantId provided, filter strictly
        if (variantId) {
            relevantUsages = relevantUsages.filter(u => u.variantId === variantId);
        }

        const totalUsage = relevantUsages.length;
        const shootCount = relevantUsages.filter(u => u.purpose.toLowerCase().includes('studio') || u.focusContext?.type === 'shootDay').length;
        const eventCount = relevantUsages.filter(u => u.purpose.toLowerCase().includes('cưới') || u.purpose.toLowerCase().includes('ăn hỏi') || u.focusContext?.type === 'eventDay').length;

        let upgradeRev = 0;
        let rentalRev = 0;

        const relevantContractIds = new Set(relevantUsages.map(u => u.contractId));

        contracts.forEach(c => {
            if (!relevantContractIds.has(c.id)) return;

            c.items.forEach(ci => {
                // Rental Revenue: Check if this Specific Item was rented
                if (ci.type === 'Dịch vụ lẻ' && ci.item && (ci.item as any).id === item.id) {
                    // Robust check: if contract item stores variantId, use it. 
                    // Currently types don't strictly enforce variantId on SelectedContractItem top level, 
                    // but UsageRecord does. We rely on UsageRecord for "relevantContractIds".

                    // Optimization: If we are calculating for a specific variant, we assume the usage record implies this item *was* the one used/rented.
                    // However, multiple variants of same item could be in same contract.
                    // Simple attribution: Split price by quantity? Or just attribute full price if *any* variant used?
                    // Strict attribution requires Contract Item -> Variant mapping.
                    // For now: Attribute proportional revenue if multiple variants used in same contract? 
                    // Simplification: Attribute full rental price to the variant usage (since it's a rental fee per unit usually).
                    const price = (ci.item as any).price || 0;
                    // Count how many of THIS variant were used in this contract?
                    // Usage records for this contract & variant
                    const variantUsagesInContract = relevantUsages.filter(u => u.contractId === c.id).length;
                    if (variantUsagesInContract > 0) {
                        rentalRev += (price * variantUsagesInContract);
                    }
                }

                // Upgrade Revenue (From adjustments)
                if (ci.priceAdjustments) {
                    ci.priceAdjustments.forEach(adj => {
                        // Check if adjustment reason specifically mentions this item ID or Name
                        if (adj.amount > 0 && (adj.reason.includes(item.id) || adj.reason.includes(item.name))) {
                            // If variants, hard to distinguish which variant triggered upgrade without specific text.
                            // We attribute to the variant if this variant was used in the contract.
                            // To avoid double counting when summing up, we might need caution.
                            // But request is "Specific metrics for this code". So showing "associated upgrade revenue" is acceptable.
                            upgradeRev += adj.amount;
                        }
                    });
                }
            });
        });

        return { totalUsage, shootCount, eventCount, upgradeRev, rentalRev };
    };

    // --- FILTER LOGIC ---
    useEffect(() => {
        if (inventoryRedirect && inventoryRedirect.target === 'lost') {
            setViewLostItems(true);
            if (inventoryRedirect.itemCode) {
                setLostFilters(prev => ({ ...prev, itemCode: inventoryRedirect.itemCode! }));
            }
            setInventoryRedirect(null);
        }
    }, [inventoryRedirect, setInventoryRedirect]);


    const handleFilterChange = (filterName: keyof typeof filters, value: string) => setFilters(prev => ({ ...prev, [filterName]: value }));
    const clearFilters = () => setFilters({ name: '', status: '', minPrice: '', maxPrice: '', color: '', subCategory: '', itemType: '' });
    const handleLostFilterChange = (filterName: keyof typeof lostFilters, value: string) => setLostFilters(prev => ({ ...prev, [filterName]: value }));
    const clearLostFilters = () => setLostFilters({ contract: '', itemCode: '', startDate: '', endDate: '' });

    const handleDelete = (itemId: string) => {
        if (readOnly) return;

        const itemToDelete = inventoryItems.find(i => i.id === itemId);
        if (!itemToDelete) return;

        // Check for active usage
        const activeVariants = itemToDelete.variants.filter(v =>
            v.status === 'Đang thuê' || v.status === 'Chờ lấy'
        );

        if (activeVariants.length > 0) {
            alert(`KHÔNG THỂ XÓA!\nSản phẩm này đang có ${activeVariants.length} phiên bản đang được sử dụng (Đang thuê/Chờ lấy).\nVui lòng thu hồi hoặc hoàn thành các hợp đồng liên quan trước.`);
            return;
        }

        if (window.confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${itemToDelete.name}"?\nHành động này không thể hoàn tác.`)) {
            onDeleteItem(itemId);
        }
    };

    // --- RESTORE HANDLER ---
    const handleRestore = (item: InventoryItem, variantId: string) => {
        if (readOnly) return;
        if (window.confirm("Bạn có chắc muốn khôi phục sản phẩm này về trạng thái 'Sẵn sàng' và đưa vào kho?")) {
            const newVariants = item.variants.map(v =>
                v.id === variantId ? { ...v, status: 'Sẵn sàng' as const, location: v.originalLocation || 'Kho Lễ Tân' } : v
            );

            const logEntry = {
                date: getVietnamTimeLogString(),
                user: user?.name || 'Staff',
                team: user?.team || 'System',
                field: 'Khôi phục (Từ Loại bỏ)',
                oldValue: 'Loại bỏ',
                newValue: 'Sẵn sàng'
            };

            onSaveItem({ ...item, variants: newVariants, editHistory: [...(item.editHistory || []), logEntry] });
            alert("Đã khôi phục sản phẩm thành công!");
        }
    };

    const filteredItems = useMemo(() => {
        return inventoryItems.filter(item => {
            const variants = item.variants || [];
            const activeVariants = variants.filter(v => v.status !== 'Loại bỏ');

            if (!viewLostItems) {
                // Standard view: Show items with active variants matching filters
                if (activeVariants.length === 0 && !variants.some(v => v.status === 'Loại bỏ')) return false;

                const baseMatch = (!filters.name || item.name.toLowerCase().includes(filters.name.toLowerCase()) || item.id.toLowerCase().includes(filters.name.toLowerCase())) &&
                    (!filters.minPrice || item.rentalPrice >= Number(filters.minPrice)) &&
                    (!filters.maxPrice || item.rentalPrice <= Number(filters.maxPrice)) &&
                    (!filters.color || (item.details.color && item.details.color.toLowerCase().includes(filters.color.toLowerCase()))) &&
                    (!filters.subCategory || item.subCategory === filters.subCategory || item.itemType === filters.subCategory) &&
                    (!filters.itemType || item.itemType === filters.itemType);

                return baseMatch && item.category === activeTab &&
                    (!filters.status || activeVariants.some(v => v.status === filters.status));

            } else {
                // Lost View: Show items with ANY lost variant matching lost filters
                const hasLostVariant = variants.some(v => v.status === 'Loại bỏ');
                if (!hasLostVariant) return false;

                if (lostFilters.itemCode && !item.id.toLowerCase().includes(lostFilters.itemCode.toLowerCase()) && !item.name.toLowerCase().includes(lostFilters.itemCode.toLowerCase())) return false;

                // Contract filter logic is tricky as history is deep. For MVP, we filter by name/code primarily.
                // If contract ID provided, check if ANY history log mentions it or usage history
                if (lostFilters.contract) {
                    const term = lostFilters.contract.toLowerCase();
                    const historyMatch = item.editHistory.some(h => h.newValue.toLowerCase().includes(term) || (h.oldValue && h.oldValue.toLowerCase().includes(term)));
                    if (!historyMatch) return false;
                }

                return true;
            }
        });
    }, [inventoryItems, filters, activeTab, viewLostItems, lostFilters]);

    // --- BULK DOWNLOAD LOGIC (REFACTORED) ---
    const executeDownload = async (itemsToDownload: InventoryItem[], subCategory?: string) => {
        if (itemsToDownload.length === 0) {
            alert("Danh sách tải trống.");
            return;
        }

        setIsZipping(true);
        try {
            const zip = new JSZip();
            const safeName = (subCategory || activeTab)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd').replace(/Đ/g, 'D')
                .replace(/[^a-zA-Z0-9]/g, '_')
                .toLowerCase();

            const folderName = `inventory_${safeName}_${getVietnamDateString()}`;
            const folder = zip.folder(folderName);
            let successCount = 0;

            const processImageToBlob = (item: InventoryItem): Promise<{ blob: Blob, filename: string } | null> => {
                return new Promise((resolve) => {
                    const img = new Image();
                    img.crossOrigin = "anonymous";
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        canvas.width = img.naturalWidth;
                        canvas.height = img.naturalHeight;
                        const ctx = canvas.getContext('2d');

                        if (ctx) {
                            ctx.drawImage(img, 0, 0);
                            const subtitle = item.id;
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

                            canvas.toBlob((blob) => {
                                if (blob) {
                                    const safeItemName = item.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
                                    resolve({ blob, filename: `${item.id}_${safeItemName}.png` });
                                } else {
                                    resolve(null);
                                }
                            }, 'image/png');
                        } else {
                            resolve(null);
                        }
                    };
                    img.onerror = () => resolve(null);
                    img.src = item.imageUrl;
                });
            };

            const BATCH_SIZE = 5;
            for (let i = 0; i < itemsToDownload.length; i += BATCH_SIZE) {
                const batch = itemsToDownload.slice(i, i + BATCH_SIZE);
                const results = await Promise.all(batch.map(item => processImageToBlob(item)));
                results.forEach(res => { if (res) { folder?.file(res.filename, res.blob); successCount++; } });
            }

            if (successCount > 0) {
                const content = await zip.generateAsync({ type: "blob" });
                const saveAs = (FileSaver as any).saveAs || FileSaver;
                saveAs(content, `inventory_images_${safeName}.zip`);
            } else {
                alert("Không thể tải ảnh nào. Vui lòng kiểm tra đường truyền ảnh.");
            }
        } catch (error) {
            console.error("Error creating zip:", error);
            alert("Đã xảy ra lỗi khi tạo file nén.");
        } finally {
            setIsZipping(false);
            setIsBulkDownloadModalOpen(false);
        }
    };

    const getDisplayStatuses = (variants: InventoryItemVariant[], item: InventoryItem) => {
        const statuses = [...new Set(variants.filter(v => v.status !== 'Loại bỏ').map(v => v.status))];
        if (statuses.length === 0) return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusClass('Loại bỏ')}`}>Đã loại bỏ</span>;
        return (<div className="flex flex-wrap gap-1 justify-center">{statuses.map(status => (<button key={status} onClick={(e) => { e.stopPropagation(); setStatusDetailModal({ isOpen: true, status, item }); }} className={`px-2 py-1 rounded-full text-xs font-semibold border hover:opacity-80 transition-opacity ${getStatusClass(status)}`}>{status === 'Đang thuê' ? 'Đang sử dụng' : status}</button>))}</div>);
    };

    const openBatchPrintModal = (item?: InventoryItem) => {
        if (item) setItemsToBatchPrint([item]);
        else setItemsToBatchPrint(undefined);
        setIsBatchPrintModalOpen(true);
    };

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    // --- EXPANDED ROW COMPONENT ---
    const ExpandedRow: React.FC<{ item: InventoryItem }> = ({ item }) => {
        const variants = item.variants.filter(v => v.status !== 'Loại bỏ');

        // Flatten all pieces from all variants
        const allPieces = variants.flatMap(v =>
            (v.pieces || []).map(p => ({
                ...p,
                size: v.size // Include size in piece info for display
            }))
        );

        return (
            <tr className="bg-app-bg/30">
                <td colSpan={100} className="p-0">
                    <div className="p-4 bg-app-bg/50 border-y border-app shadow-inner">
                        <h4 className="text-xs font-bold text-app-secondary mb-2 uppercase">Danh sách mã QR (Chi tiết)</h4>

                        {allPieces.length > 0 ? (
                            <table className="w-full text-xs bg-white dark:bg-gray-800 rounded border border-purple-200">
                                <thead className="bg-purple-50 text-purple-800">
                                    <tr>
                                        <th className="p-2 text-left">Mã QR (Duy nhất)</th>
                                        <th className="p-2 text-center">Size</th>
                                        <th className="p-2 text-center">Trạng thái</th>
                                        <th className="p-2 text-left">Vị trí</th>
                                        <th className="p-2 text-left">Ghi chú</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {allPieces.map((p) => (
                                        <tr
                                            key={p.id}
                                            onClick={(e) => { e.stopPropagation(); setQrPreviewVariantId(p.id); }}
                                            className="hover:bg-purple-100 cursor-pointer transition-colors"
                                        >
                                            <td className="p-2 font-mono font-bold text-gray-700 dark:text-gray-300">{p.id}</td>
                                            <td className="p-2 text-center font-bold">{p.size}</td>
                                            <td className="p-2 text-center"><span className={`px-1.5 py-0.5 rounded border ${getStatusClass(p.status)}`}>{p.status}</span></td>
                                            <td className="p-2 text-gray-500">{p.location || item.variants.find(v => v.size === p.size)?.location || ''}</td>
                                            <td className="p-2 text-gray-500 italic">{p.notes || '--'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="text-center py-4 text-gray-500 italic">
                                Chưa có mã QR chi tiết nào được tạo.
                            </div>
                        )}
                    </div>
                </td>
            </tr>
        );
    };

    const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
    const toggleExpand = (itemId: string) => {
        setExpandedItems(prev => {
            const next = new Set(prev);
            if (next.has(itemId)) next.delete(itemId);
            else next.add(itemId);
            return next;
        });
    };

    return (
        <div className="space-y-6">
            {/* Detail Modals */}
            {detailItem && (
                <InventoryItemDetailModal
                    item={detailItem}
                    onClose={() => setDetailItem(null)}
                    onSave={(item) => { onSaveItem(item); setDetailItem(null); }}
                    readOnly={readOnly}
                />
            )}
            {lightboxItem && <ImageDetailLightbox isOpen={!!lightboxItem} onClose={() => setLightboxItem(null)} imageUrl={lightboxItem.imageUrl} title={lightboxItem.name} subtitle={lightboxItem.id} details={[{ label: 'Giá thuê', value: `${lightboxItem.rentalPrice.toLocaleString('vi-VN')} đ` }]} variant="gallery" />}
            {isItemModalOpen && !readOnly && <InventoryItemModal isOpen={isItemModalOpen} onClose={() => setIsItemModalOpen(false)} onSave={(newItem) => {
                onSaveItem(newItem);
                setIsItemModalOpen(false);
                // Auto-trigger Batch Print for the new item
                setItemsToBatchPrint([newItem]);
                setIsBatchPrintModalOpen(true);
                alert("Đã thêm sản phẩm thành công! Đang chuyển sang giao diện in tem...");
            }} existingSkus={inventoryItems.map(i => i.id)} />}
            {usageDetailModal.isOpen && usageDetailModal.item && <UsageDetailListModal isOpen={usageDetailModal.isOpen} onClose={() => setUsageDetailModal({ ...usageDetailModal, isOpen: false })} type={usageDetailModal.type} item={usageDetailModal.item} />}
            {statusDetailModal && <StatusDetailModal isOpen={statusDetailModal.isOpen} onClose={() => setStatusDetailModal(null)} status={statusDetailModal.status} item={statusDetailModal.item} processingItems={processingItems} />}

            {/* VARIANT ACTION MODAL */}
            {/* VARIANT ACTION MODAL (Removed: Opening directly in new window) */}

            {/* DIRECT QR PREVIEW OVERLAY */}
            {qrPreviewVariantId && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-8">
                    {/* Backdrop */}
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setQrPreviewVariantId(null)}></div>

                    {/* Window Container (Approx 90% width/height to give that 80-90% feel) */}
                    <div className="bg-white dark:bg-gray-900 w-full max-w-[95%] h-[90vh] rounded-2xl shadow-2xl overflow-hidden relative z-[210] flex flex-col ring-1 ring-white/10">
                        {/* Close Button (Floating inside) */}
                        <div className="absolute top-3 right-4 z-50">
                            <button
                                onClick={() => setQrPreviewVariantId(null)}
                                className="bg-white/90 dark:bg-gray-800/90 p-2 rounded-full shadow-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-gray-500 hover:text-red-500 transition-all transform hover:scale-105 border border-gray-100 dark:border-gray-700"
                                title="Đóng cửa sổ"
                            >
                                <XMarkIcon className="h-6 w-6" />
                            </button>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
                            <InventoryItemPublicView
                                itemCode={qrPreviewVariantId}
                                onBack={() => setQrPreviewVariantId(null)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {!readOnly && isBatchPrintModalOpen && (
                <BatchPrintLabelModal
                    isOpen={isBatchPrintModalOpen}
                    onClose={() => setIsBatchPrintModalOpen(false)}
                    initialItems={itemsToBatchPrint}
                />
            )}

            {isBulkDownloadModalOpen && (
                <BulkDownloadModal
                    isOpen={isBulkDownloadModalOpen}
                    onClose={() => setIsBulkDownloadModalOpen(false)}
                    inventoryItems={inventoryItems.filter(i => i.category === activeTab)}
                    onConfirm={executeDownload}
                    isProcessing={isZipping}
                />
            )}

            <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-app-primary">{viewLostItems ? 'Danh sách Mất / Loại bỏ' : 'Quản lý Kho'}</h3>
                <div className="flex gap-2">
                    {!viewLostItems && (
                        <button
                            onClick={() => setIsBulkDownloadModalOpen(true)}
                            className="font-bold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2 bg-gray-200 text-gray-800 hover:bg-gray-300"
                            title="Tải ảnh các sản phẩm (File ZIP)"
                        >
                            <ArrowDownTrayIcon className="h-5 w-5" /> Tải ảnh (Có mã số)
                        </button>
                    )}
                    {!viewLostItems && !readOnly && (
                        <button
                            onClick={() => openBatchPrintModal()}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2"
                        >
                            <PrinterIcon className="h-5 w-5" /> In Tem / Mã QR
                        </button>
                    )}
                    <button onClick={() => setViewLostItems(!viewLostItems)} className={`font-bold py-2 px-4 rounded-lg shadow-md transition-colors ${viewLostItems ? 'bg-gray-200 text-gray-800 hover:bg-gray-300' : 'bg-red-100 text-red-700 border border-red-300 hover:bg-red-200'}`}>
                        {viewLostItems ? 'Quay lại Kho' : '⚠️ Danh sách Mất/Hủy'}
                    </button>
                    {!viewLostItems && !readOnly && <button onClick={() => setIsItemModalOpen(true)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors">Thêm Sản phẩm</button>}
                </div>
            </div>

            {!viewLostItems && (
                <div className="border-b border-app"><nav className="-mb-px flex space-x-6 overflow-x-auto hide-scrollbar" aria-label="Tabs">{dynamicCategories.map((category) => (<button key={category} onClick={() => { setActiveTab(category); clearFilters(); }} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === category ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)]' : 'border-transparent text-app-secondary hover:text-app-primary'}`}>{category}</button>))}</nav></div>
            )}

            <div className="bg-app-card p-4 rounded-lg border border-app">
                {viewLostItems ? (
                    <div className="flex flex-wrap gap-4 items-end">
                        <div className="flex-grow min-w-[200px] lg:max-w-xs">
                            <label htmlFor="filter-lost-contract" className={labelClass}>Mã HĐ / Tên nhóm Zalo / Mã SP</label>
                            <input id="filter-lost-contract" type="text" placeholder="Tìm kiếm..." value={lostFilters.itemCode} onChange={e => handleLostFilterChange('itemCode', e.target.value)} className={inputClass} />
                        </div>
                        <button onClick={clearLostFilters} className="py-2 px-4 border border-app rounded-md text-sm font-medium text-app-secondary hover:bg-app-hover h-[38px]">Xóa bộ lọc</button>
                    </div>
                ) : (
                    <div className="flex flex-wrap gap-4">
                        <div className="flex-grow min-w-[200px] lg:max-w-xs"><label htmlFor="filter-name" className={labelClass}>Tìm theo Tên / Mã</label><input id="filter-name" type="text" placeholder="VD: Váy cưới, VCXX..." value={filters.name} onChange={e => handleFilterChange('name', e.target.value)} className={inputClass} /></div>

                        {/* Sub-category Filter (Dynamic based on Tab) */}
                        {/* Sub-category Filter (Dynamic based on Tab) */}
                        <div className="flex-grow min-w-[150px]">
                            <label htmlFor="filter-subcategory" className={labelClass}>
                                {activeTab === 'Trang phục' ? 'Loại trang phục' : activeTab === 'Phụ kiện' ? 'Loại phụ kiện' : 'Danh mục con'}
                            </label>
                            <select
                                id="filter-subcategory"
                                value={filters.subCategory}
                                onChange={e => handleFilterChange('subCategory', e.target.value)}
                                className={inputClass}
                            >
                                <option value="">Tất cả</option>
                                {activeTab === 'Trang phục' ? (
                                    <>
                                        {/* Render Grouped Options for Costumes */}
                                        {Object.entries(COSTUME_GROUPS).map(([group, items]) => (
                                            <optgroup key={group} label={group}>
                                                {items.map((item, idx) => <option key={`${item}-${idx}`} value={item}>{item}</option>)}
                                            </optgroup>
                                        ))}

                                        {/* Render Custom Groups from LocalStorage if needed, or just flattened "Others" */}
                                        {(() => {
                                            // Handle custom items that might not fit in standard groups or are newly added
                                            const customCostumeMap = JSON.parse(localStorage.getItem('custom_costume_map') || '{}');
                                            const customGroups = Object.entries(customCostumeMap);

                                            if (customGroups.length > 0) {
                                                return customGroups.map(([group, items]: [string, any]) => (
                                                    <optgroup key={`custom-${group}`} label={`${group} (Mới)`}>
                                                        {Array.isArray(items) && items.map((item: string, idx: number) => <option key={`custom-${item}-${idx}`} value={item}>{item}</option>)}
                                                    </optgroup>
                                                ));
                                            }
                                            return null;
                                        })()}

                                        <option value="Khác">Khác</option>
                                    </>
                                ) : (
                                    // Non-Costume tabs (Accessories etc) - Flat list or just map existing options
                                    subCategoryOptions.map((opt, idx) => (
                                        <option key={`${opt}-${idx}`} value={opt}>{opt}</option>
                                    ))
                                )}
                            </select>
                        </div>

                        <div className="flex-grow min-w-[150px]"><label htmlFor="filter-status" className={labelClass}>Trạng thái</label><select id="filter-status" value={filters.status} onChange={e => handleFilterChange('status', e.target.value)} className={inputClass}><option value="">Tất cả</option><option value="Sẵn sàng">Sẵn sàng</option><option value="Chờ lấy">Chờ lấy</option><option value="Đang thuê">Đang thuê</option><option value="Bảo trì">Bảo trì</option></select></div>
                        <div className="flex items-end"><button onClick={clearFilters} className="w-full py-2 px-4 border border-app rounded-md text-sm font-medium text-app-secondary hover:bg-app-hover">Xóa bộ lọc</button></div>
                    </div>
                )}
            </div>

            <div className="bg-app-card rounded-lg shadow-inner border border-app overflow-x-auto">
                {!viewLostItems ? (
                    <table className="w-full text-sm text-left text-app-secondary">
                        <thead className="text-xs uppercase bg-app-bg/50">
                            <tr>
                                <th className="px-4 py-3">Hình ảnh</th>
                                <th className="px-4 py-3">Tên Sản Phẩm (Mã Parent)</th>
                                <th className="px-4 py-3">Vị trí</th>
                                <th className="px-4 py-3 text-center">Số lượng & Size</th>
                                <th className="px-4 py-3 text-right">Giá thuê</th>
                                <th className="px-4 py-3 text-center">Trạng Thái</th>
                                {isManager && <th className="px-4 py-3">Thống kê</th>}
                                {!readOnly && <th className="px-4 py-3 text-center">Hành Động</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {filteredItems.map((item) => {
                                const activeVariants = item.variants.filter(v => v.status !== 'Loại bỏ');
                                const isMultiVariant = activeVariants.length > 1;
                                const isExpanded = expandedItems.has(item.id);

                                // Specific logic for SINGLE variant items: Show their precise single stats directly
                                // For MULTI variant items: Show aggregate, and expand for precise.

                                const stats = getStats(item); // Aggregate

                                // For single variant, we can pass variantId to getStats to be precise immediately if needed
                                // But generic getStats(item) already aggregates all. If only 1 variant, aggregate = specific.
                                // So we just use 'stats' variable.

                                const uniqueFutureUsage = new Set((item.usageHistory?.future || []).map(u => u.contractId)).size;
                                const now = new Date(); now.setHours(0, 0, 0, 0); const twoDaysLater = new Date(now.getTime() + (2 * 24 * 60 * 60 * 1000));
                                const hasUrgentFuture = (item.usageHistory?.future || []).some(u => { const d = new Date(u.startDate); d.setHours(0, 0, 0, 0); return d >= now && d <= twoDaysLater; });
                                const futureClass = hasUrgentFuture ? 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100' : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100';
                                const pastClass = 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100';

                                return (
                                    <React.Fragment key={item.id}>
                                        <tr className={`hover:bg-app-hover ${isExpanded ? 'bg-app-hover' : ''}`}>
                                            <td className="px-4 py-2 cursor-pointer" onClick={() => setLightboxItem(item)}><img src={item.imageUrl} alt={item.name} className="h-12 w-12 rounded-md object-cover" /></td>
                                            <td className="px-4 py-2 font-medium text-app-primary cursor-pointer" onClick={() => setDetailItem(item)}>
                                                {item.name}
                                                <span className="block text-xs font-mono text-app-secondary">{item.id}</span>
                                                {isMultiVariant && <button onClick={(e) => { e.stopPropagation(); toggleExpand(item.id); }} className="mt-1 text-xs text-[var(--color-accent-600)] hover:underline flex items-center gap-1">{isExpanded ? 'Thu gọn' : `Xem chi tiết ${activeVariants.length} mã QR`}</button>}
                                            </td>
                                            <td className="px-4 py-2 cursor-pointer" onClick={() => setDetailItem(item)}>{getDisplayLocations(item.variants)}</td>
                                            <td className="px-4 py-2 text-center cursor-pointer" onClick={() => setDetailItem(item)}>{getDisplayQuantityAndSize(item.variants)}</td>
                                            <td className="px-4 py-2 text-right font-mono text-green-500 cursor-pointer" onClick={() => setDetailItem(item)}>{item.rentalPrice.toLocaleString('vi-VN')} đ</td>
                                            <td className="px-4 py-2 text-center">
                                                {isMultiVariant ? (
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className="text-xs text-app-secondary">Tổng hơp:</span>
                                                        {getDisplayStatuses(item.variants, item)}
                                                    </div>
                                                ) : (
                                                    // Single variant: Show specific status directly
                                                    getDisplayStatuses(item.variants, item)
                                                )}
                                            </td>

                                            {/* Statistics Column */}
                                            {isManager && (() => {
                                                return (
                                                    <td className="px-4 py-2 text-xs">
                                                        <div className="flex flex-col gap-1">
                                                            {/* Usage Count (Visible to Managers) */}
                                                            <div className={`cursor-pointer transition-colors flex flex-col justify-center gap-0.5 px-2 py-1 rounded border ${pastClass}`} onClick={() => setUsageDetailModal({ isOpen: true, type: 'past', item })}>
                                                                <div className="flex justify-between items-center w-full gap-2">
                                                                    <span>Dùng:</span><span className="font-bold">{stats.totalUsage} lượt</span>
                                                                </div>
                                                                <div className="text-[9px] opacity-80 flex justify-between w-full border-t border-blue-200 pt-0.5 mt-0.5">
                                                                    <span>({stats.shootCount} Studio | {stats.eventCount} Tiệc)</span>
                                                                </div>
                                                            </div>

                                                            {/* Future Usage Badge */}
                                                            <div className={`cursor-pointer transition-colors flex items-center justify-between gap-2 px-2 py-1 rounded border ${futureClass}`} onClick={() => setUsageDetailModal({ isOpen: true, type: 'future', item })}>
                                                                <span className="text-[10px]">Sắp tới:</span>
                                                                <div className="flex items-center gap-1">
                                                                    {hasUrgentFuture && <ClockIcon className="h-3 w-3 animate-pulse" />}
                                                                    <span className="font-bold">{uniqueFutureUsage}</span>
                                                                </div>
                                                            </div>

                                                            {/* Revenue (Visible to Director ONLY) */}
                                                            {isDirector && (
                                                                <div className="mt-1 bg-green-50 border border-green-200 rounded px-2 py-1">
                                                                    <div className="flex justify-between gap-2 text-[10px]">
                                                                        <span className="text-green-700 font-semibold">Doanh thu:</span>
                                                                        <span className="font-bold text-green-700">{(stats.upgradeRev + stats.rentalRev).toLocaleString()}</span>
                                                                    </div>
                                                                    <div className="text-[9px] text-green-600 pl-1 border-l border-green-300 mt-0.5">
                                                                        <div>+ Nâng cấp: {stats.upgradeRev.toLocaleString()}</div>
                                                                        <div>+ Thuê lẻ: {stats.rentalRev.toLocaleString()}</div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                );
                                            })()}
                                            {!readOnly && (
                                                <td className="px-4 py-2 text-center">
                                                    <div className="flex justify-center gap-2">
                                                        {/* QR Action for Single Variant (Direct Access) */}
                                                        {!isMultiVariant && item.variants.length > 0 && (
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); setQrPreviewVariantId(item.variants[0].id); }}
                                                                className="text-purple-600 hover:text-purple-900 text-xs p-1 border border-purple-200 rounded bg-purple-50 hover:bg-purple-100 transition-colors"
                                                                title="Cập nhật / Tác vụ (QR)"
                                                            >
                                                                <span className="font-bold text-[10px]">QR / Tác vụ</span>
                                                            </button>
                                                        )}
                                                        <button onClick={() => openBatchPrintModal(item)} className="text-blue-600 hover:text-blue-900 text-xs p-1" title="In Tem / Mã QR"><PrinterIcon className="h-5 w-5" /></button>
                                                        <button onClick={() => handleDelete(item.id)} className="text-red-600 hover:text-red-900 text-xs p-1" title="Xóa"><ArchiveBoxIcon className="h-5 w-5" /></button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                        {/* EXPANDED ROWS FOR MULTI-VARIANT ITEMS */}
                                        {isMultiVariant && isExpanded && <ExpandedRow item={item} />}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                ) : (
                    <table className="w-full text-sm text-left text-app-secondary">
                        <thead className="text-xs uppercase bg-red-50 dark:bg-red-900/20 text-red-700">
                            <tr>
                                <th className="px-4 py-3">Hình ảnh</th>
                                <th className="px-4 py-3">Tên (Mã)</th>
                                <th className="px-4 py-3">Size (Mất)</th>
                                <th className="px-4 py-3">Ngày ghi nhận</th>
                                <th className="px-4 py-3">Nguyên nhân / Ghi chú</th>
                                {isDirector && <th className="px-4 py-3 text-center bg-red-100 text-red-800 border-l border-red-200">Thống kê (GĐ)</th>}
                                <th className="px-4 py-3 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {filteredItems.map(item => {
                                const lostVariants = item.variants.filter(v => v.status === 'Loại bỏ' || v.status.startsWith('Mất'));
                                return lostVariants.map(v => {
                                    // Find last log relevant to this variant being lost
                                    const log = item.editHistory?.filter(h =>
                                        (h.field.includes('Báo Mất') || h.field.includes('Loại bỏ') || h.field === 'Trạng thái') &&
                                        (h.newValue.includes('Loại bỏ') || h.newValue.includes('Mất') || h.oldValue === v.status)
                                    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

                                    return (
                                        <tr key={`${item.id}-${v.id}`} className="hover:bg-red-50/50">
                                            <td className="px-4 py-2"><img src={item.imageUrl} className="h-10 w-10 rounded object-cover border border-red-200" /></td>
                                            <td className="px-4 py-2 font-bold text-gray-800">{item.name}<span className="block text-xs text-gray-500 font-mono">{item.id}</span></td>
                                            <td className="px-4 py-2 font-bold">{v.size || 'FS'}</td>
                                            <td className="px-4 py-2 font-mono text-xs">{log ? new Date(log.date).toLocaleDateString('vi-VN') : '--'}</td>
                                            <td className="px-4 py-2 text-xs italic max-w-xs">{log?.newValue || v.status}</td>
                                            {isDirector && (() => {
                                                const stats = getStats(item);
                                                return (
                                                    <td className="px-4 py-2 text-xs bg-red-50 border-l border-red-100">
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between gap-2">
                                                                <span className="text-gray-500">Sử dụng:</span>
                                                                <span className="font-bold">{stats.totalUsage}</span>
                                                            </div>
                                                            <div className="text-[10px] text-gray-500 pl-2 border-l-2 border-gray-300">
                                                                <div>• Chụp: {stats.shootCount}</div>
                                                                <div>• Tiệc: {stats.eventCount}</div>
                                                            </div>
                                                            <div className="flex justify-between gap-2 border-t border-gray-200 pt-1 mt-1">
                                                                <span className="text-gray-500">Doanh thu:</span>
                                                                <span className="font-bold text-green-600">{(stats.upgradeRev + stats.rentalRev).toLocaleString()}</span>
                                                            </div>
                                                            <div className="text-[10px] text-gray-500 pl-2 border-l-2 border-gray-300">
                                                                <div>• Nâng cấp: {stats.upgradeRev.toLocaleString()}</div>
                                                                <div>• Thuê: {stats.rentalRev.toLocaleString()}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                );
                                            })()}
                                            <td className="px-4 py-2 text-center">
                                                <button
                                                    onClick={() => handleRestore(item, v.id)}
                                                    className="text-xs bg-white border border-green-300 text-green-600 px-3 py-1.5 rounded hover:bg-green-50 shadow-sm font-bold flex items-center gap-1 mx-auto"
                                                >
                                                    <ArrowPathIcon className="h-3 w-3" /> Khôi phục
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                });
                            })}
                            {filteredItems.every(i => !i.variants.some(v => v.status === 'Loại bỏ' || v.status.startsWith('Mất'))) && (
                                <tr><td colSpan={isDirector ? 7 : 6} className="p-8 text-center text-gray-400 italic">Không có sản phẩm nào trong danh sách Mất/Hủy.</td></tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default Management;
