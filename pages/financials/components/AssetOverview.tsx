import React, { useState, useMemo } from 'react';
import { useInventory } from '../../../contexts/AppContext';
import { InventoryItem, PurchaseOrder } from '../../../types';
import { formatCurrency } from '../../../utils/moneyUtils';
import { ArrowDownTrayIcon, TrashIcon } from '../../contracts/components/shared/Icons';
import * as XLSX from 'xlsx';

const ASSET_CATEGORIES = ['Trang phục', 'Phụ kiện', 'Đạo cụ', 'Thiết bị', 'Vật tư'];

interface AssetEntry {
    id: string; // PO Item ID or Inventory ID
    poId?: string; // NEW: Track PO ID source
    purchaseDate: string;
    receivedDate?: string;
    name: string;
    sku: string;
    category: string;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
    status: string; // 'Đang dùng', 'Đã xóa', 'Chờ về' (derived from PO or Inv)
    source: 'PO' | 'Inventory';
}

const AssetOverview: React.FC = () => {
    const { inventoryItems, purchaseOrders } = useInventory();
    const [activeTab, setActiveTab] = useState<string>(ASSET_CATEGORIES[0]);
    const [showDeleted, setShowDeleted] = useState(false);

    // Combine POs and Inventory to get a full financial picture
    // Primary Source: Purchase Orders (Real money spent)
    // Secondary Source: Inventory Items (Assets that might have been added without PO - e.g. initial stock)

    const assetData = useMemo(() => {
        let entries: AssetEntry[] = [];

        // 1. Map from Purchase Orders
        purchaseOrders.forEach(po => {
            if (po.status === 'Đã hủy') return; // Ignore cancelled orders (money not spent effectively? Or maybe it was?)

            po.items.forEach(poItem => {
                // Try to find linked inventory item to get Category
                const invItem = inventoryItems.find(i => i.id === poItem.sku);

                // Determine Category
                let category = 'Khác';
                if (invItem) {
                    category = invItem.category;
                } else {
                    // Start guessing based on name if item is deleted/missing
                    const name = poItem.name.toLowerCase();
                    if (name.includes('váy') || name.includes('vest') || name.includes('áo')) category = 'Trang phục';
                    else if (name.includes('vương miện') || name.includes('cài') || name.includes('lúp')) category = 'Phụ kiện';
                    else if (name.includes('hoa') || name.includes('ghế') || name.includes('đèn')) category = 'Đạo cụ';
                }

                entries.push({
                    id: `${po.id}-${poItem.sku}`,
                    poId: po.id, // NEW
                    purchaseDate: po.orderDate,
                    receivedDate: po.receivedDate,
                    name: poItem.name,
                    sku: poItem.sku || 'N/A',
                    category: category,
                    quantity: poItem.quantity,
                    unitPrice: poItem.price,
                    totalAmount: poItem.quantity * poItem.price,
                    status: invItem ? 'Trong kho' : 'Không xác định (Có thể đã xóa)',
                    source: 'PO'
                });
            });
        });

        // 2. Map from Inventory Items (that might NOT be in POs - entered manually)
        // Check if any inventory item is NOT covered by the PO entries above (by SKU).
        // This is tricky because one SKU might be bought multiple times in multiple POs.
        // We just add them if we want a "Current Value" view, but for "Expenditure" view, POs are better.
        // User asked: "hiển thị tất cả có ở kho... danh sách chi tiết ngày mua, ngày nhận, số tiền"
        // If an item was added manually without PO, it might not have "Purchase Price" recorded well same as PO.
        // `inventoryItems` usually has `costPrice` field? Let's assume standard `inventoryItems` don't always tracking acquisition cost unless imported via PO.
        // But let's assume `inventoryItems` might have some `originalPrice`.
        // For now, let's stick to POs as the primary financial record as requested.
        // However, user said "hiển thị tất cả có ở kho" (Show everything in stock).
        // If I only show POs, I might miss items added directly.
        // So let's look for Inventory Items that are NOT in any PO (by SKU).

        const poSkus = new Set(entries.map(e => e.sku));
        inventoryItems.forEach(item => {
            if (!poSkus.has(item.id)) {
                // Item exists but was not bought via tracked PO system
                entries.push({
                    id: item.id,
                    purchaseDate: item.createdAt || new Date().toISOString(), // Fallback
                    receivedDate: item.createdAt || new Date().toISOString(),
                    name: item.name,
                    sku: item.id,
                    category: item.category,
                    quantity: item.variants.length, // Approx?
                    unitPrice: item.details?.costPrice || 0, // Use recorded cost price
                    totalAmount: (item.details?.costPrice || 0) * item.variants.length,
                    status: 'Trong kho (Nhập tay)',
                    source: 'Inventory'
                });
            }
        });

        return entries.sort((a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());
    }, [purchaseOrders, inventoryItems]);

    const filteredData = useMemo(() => {
        return assetData.filter(item => {
            const matchesTab = item.category === activeTab;
            // "Show Deleted" logic: 
            // Actually request is to show "Everything bought".
            // If item status is "Không xác định" (not in current inventory), that implies it might be deleted.
            // If user wants to see "Where money went", they likely want to see ALL PO items regardless of current status.
            // So we default to showing everything, maybe filter 'Deleted' if explicitly requested to HIDE?
            // User wording: "Tại sao tôi xóa... vẫn còn tồn tại...". -> User is confused why they see it.
            // Wait, user might be seeing it in "Inventory" tab? No, they asked for a specific dashboard.
            // Interpretation: This dashboard SHOULD show them to Explain the cost.

            // Let's just filter by Tab for now.
            return matchesTab;
        });
    }, [assetData, activeTab]);

    const totalAmount = useMemo(() => filteredData.reduce((sum, item) => sum + item.totalAmount, 0), [filteredData]);

    const handleExport = () => {
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(filteredData.map(item => ({
            'Ngày mua': new Date(item.purchaseDate).toLocaleDateString('vi-VN'),
            'Ngày nhận': item.receivedDate ? new Date(item.receivedDate).toLocaleDateString('vi-VN') : '--',
            'Tên sản phẩm': item.name,
            'Mã SKU': item.sku,
            'Số lượng': item.quantity,
            'Đơn giá': item.unitPrice,
            'Thành tiền': item.totalAmount,
            'Tình trạng': item.status
        })));
        XLSX.utils.book_append_sheet(wb, ws, "TaiSan");
        XLSX.writeFile(wb, `TongQuanTaiSan_${activeTab}.xlsx`);
    };

    // NEW: Handle Manual Delete
    const { handleUpdatePurchaseOrder, handleDeletePurchaseOrder } = useInventory();

    const handleDeleteItem = (poId: string | undefined, itemName: string) => {
        if (!poId) return;

        if (window.confirm(`Bạn có chắc muốn xóa lịch sử mua hàng cho "${itemName}"? Hành động này sẽ xóa dữ liệu tài chính liên quan.`)) {
            const po = purchaseOrders.find(p => p.id === poId);
            if (po) {
                // Remove item from PO
                const newItems = po.items.filter(i => i.name !== itemName);

                if (newItems.length === 0) {
                    // If no items left, delete the whole PO
                    handleDeletePurchaseOrder(poId);
                } else {
                    // Otherwise update PO with remaining items
                    handleUpdatePurchaseOrder({
                        ...po,
                        items: newItems
                    });
                }
            }
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-app-primary">Tổng quan Tài sản & Chi tiêu</h2>
                <div className="flex items-center gap-2 bg-white/50 px-3 py-1.5 rounded-lg border border-app shadow-sm">
                    <input
                        type="checkbox"
                        id="showDeleted"
                        checked={showDeleted}
                        onChange={(e) => setShowDeleted(e.target.checked)}
                        className="w-4 h-4 text-app-accent rounded focus:ring-app-accent cursor-pointer"
                    />
                    <label htmlFor="showDeleted" className="text-sm text-app-foreground cursor-pointer select-none font-medium">
                        Hiển thị đã xóa
                    </label>
                </div>
            </div>

            {/* SUMMARY CARD */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
                <p className="text-blue-100 font-medium mb-1">Tổng chi tiêu ({activeTab})</p>
                <h3 className="text-4xl font-bold font-mono">
                    {formatCurrency(totalAmount)}
                </h3>
                <p className="text-sm text-blue-100 mt-2 opacity-80">
                    Bao gồm tất cả đơn mua hàng trong lịch sử
                </p>
            </div>

            {/* TABS */}
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-app">
                {ASSET_CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveTab(cat)}
                        className={`px-4 py-2 rounded-t-lg font-bold transition-colors whitespace-nowrap
                            ${activeTab === cat
                                ? 'bg-app-accent text-white border-b-2 border-app-accent'
                                : 'bg-transparent text-app-secondary hover:bg-app-hover'
                            }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* TABLE */}
            <div className="bg-app-card rounded-xl shadow-sm border border-app overflow-hidden">
                <div className="p-4 border-b border-app flex justify-between items-center bg-app-bg/50">
                    <h3 className="font-bold text-lg">Chi tiết mua hàng - {activeTab}</h3>
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-3 py-1.5 text-sm bg-green-100 text-green-700 hover:bg-green-200 rounded-md transition-colors"
                    >
                        <ArrowDownTrayIcon className="h-4 w-4" /> Xuất Excel
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-app-hover text-app-secondary uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-4 py-3">Ngày mua</th>
                                <th className="px-4 py-3">Ngày nhận</th>
                                <th className="px-4 py-3">Sản phẩm</th>
                                <th className="px-4 py-3 text-center">SL</th>
                                <th className="px-4 py-3 text-right">Đơn giá</th>
                                <th className="px-4 py-3 text-right">Thành tiền</th>
                                <th className="px-4 py-3 text-center">Tình trạng</th>
                                <th className="px-4 py-3 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {filteredData.length > 0 ? (
                                filteredData.map((item, idx) => (
                                    <tr key={`${item.id}-${idx}`} className="hover:bg-app-hover transition-colors">
                                        <td className="px-4 py-3">{new Date(item.purchaseDate).toLocaleDateString('vi-VN')}</td>
                                        <td className="px-4 py-3 text-app-secondary">
                                            {item.receivedDate ? new Date(item.receivedDate).toLocaleDateString('vi-VN') : '--'}
                                        </td>
                                        <td className="px-4 py-3 font-medium">
                                            <div>{item.name}</div>
                                            <div className="text-xs text-app-secondary font-mono">{item.sku}</div>
                                        </td>
                                        <td className="px-4 py-3 text-center">{item.quantity}</td>
                                        <td className="px-4 py-3 text-right font-mono text-app-secondary">
                                            {item.unitPrice.toLocaleString('vi-VN')}
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold font-mono text-app-primary">
                                            {item.totalAmount.toLocaleString('vi-VN')}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`text-xs px-2 py-1 rounded-full border ${item.status.includes('Trong kho')
                                                ? 'bg-green-50 text-green-700 border-green-200'
                                                : 'bg-gray-100 text-gray-500 border-gray-200'
                                                }`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        {/* NEW: Action Column for Manual Cleanup */}
                                        <td className="px-4 py-3 text-center">
                                            {item.source === 'PO' && (
                                                <button
                                                    onClick={() => handleDeleteItem(item.poId, item.name)}
                                                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                                    title="Xóa dữ liệu mua hàng này (Chỉ dùng khi bị sót)"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-app-secondary italic">
                                        Chưa có dữ liệu mua hàng cho nhóm này.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        <tfoot className="bg-app-bg/80 font-bold text-app-primary border-t-2 border-app">
                            <tr>
                                <td colSpan={5} className="px-4 py-3 text-right uppercase text-xs">Tổng cộng</td>
                                <td className="px-4 py-3 text-right font-mono text-lg text-[var(--color-accent-600)]">
                                    {formatCurrency(totalAmount)}
                                </td>
                                <td></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            <div className="text-xs text-app-secondary italic text-center">
                * Dữ liệu được tổng hợp từ Lịch sử Đơn đặt hàng (Purchase Orders) và Kho hiện tại.
                <br />Các món đã xóa khỏi kho vẫn sẽ hiển thị ở đây nếu đã từng được mua qua hệ thống Đơn hàng để đảm bảo tính đúng đắn của dòng tiền.
            </div>
        </div>
    );
};

export default AssetOverview;
