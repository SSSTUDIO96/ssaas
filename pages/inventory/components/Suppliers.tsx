
import React, { useState, useMemo } from 'react';
import { Supplier, PurchaseOrder } from '../../../types';
import SupplierCard from './SupplierCard';
import SupplierModal from './SupplierModal';
import SupplierHistoryModal from './SupplierHistoryModal';
import { usePersonnel } from '../../../contexts/AppContext';
import { SearchIcon, FilterIcon, ArrowUpIcon, ArrowDownIcon } from '../../contracts/components/shared/Icons';

type HistoryType = 'purchased' | 'canceled' | 'spent' | 'pending';

interface SuppliersProps {
    suppliers: Supplier[];
    purchaseOrders: PurchaseOrder[];
    onSave: (supplier: Supplier) => void;
    onDelete: (id: string) => void;
}

// Icons for the new stat cards (Re-use existing or import)
const ClockIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);
const ArchiveBoxIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
    </svg>
);

const XCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const BanknotesIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.75A.75.75 0 013 4.5h.75m0 0h.75A.75.75 0 015.25 6v.75m0 0H3.75m0 0A.75.75 0 013 7.5v.75m0 0v.75A.75.75 0 013.75 9h.75m0 0h.75A.75.75 0 016 8.25v-.75m0 0V6.75A.75.75 0 015.25 6h-.75m-1.5-1.5A.75.75 0 013 3.75V3m0 0v.75A.75.75 0 0 1 2.25 3h-.75m0 0h.75A.75.75 0 0 1 3 2.25V3.75m0 0V3m0 0A.75.75 0 0 1 3.75 3h.75m0 0h.75a.75.75 0 0 1 1.75.75v.75m0 0V3.75A.75.75 0 0 1 5.25 3h-.75m-1.5 9.75a.75.75 0 0 1 1.75-.75h.75a.75.75 0 0 1 1.75.75v.75a.75.75 0 0 1-.75.75v-.75zm0 0H3.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 013.75 15h.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 015.25 15h-.75M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);


const TotalStatCard: React.FC<{ label: string; value: string; icon: React.ReactElement; colorClass: string; }> = ({ label, value, icon, colorClass }) => (
    <div className="bg-app-card p-5 rounded-xl shadow-md flex items-start space-x-4 transition-all hover:shadow-lg hover:-translate-y-1">
        <div className={`p-3 rounded-lg ${colorClass}`}>
            {React.cloneElement<React.SVGProps<SVGSVGElement>>(icon, { className: "h-7 w-7 text-white" })}
        </div>
        <div>
            <p className="text-sm font-medium text-app-secondary">{label}</p>
            <p className="text-3xl font-bold text-app-primary mt-1">{value}</p>
        </div>
    </div>
);


const Suppliers: React.FC<SuppliersProps> = ({ suppliers = [], purchaseOrders = [], onSave, onDelete }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const { staffList } = usePersonnel();
    const staffMap = useMemo(() => new Map<number, string>(staffList.map(s => [s.id, s.name])), [staffList]);

    const [historyModalState, setHistoryModalState] = useState<{
        isOpen: boolean;
        supplier: Supplier | null;
        type: HistoryType;
    }>({ isOpen: false, supplier: null, type: 'purchased' });

    // --- Filtering & Sorting State ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');

    // Default sort by Spent Descending as per user request
    const [sortOrder, setSortOrder] = useState<'name_asc' | 'name_desc' | 'spent_desc'>('spent_desc');

    // SAFE ARRAY ACCESS
    const safeSuppliers = suppliers || [];
    const safePurchaseOrders = purchaseOrders || [];

    const totalStats = useMemo(() => {
        const pendingOrders = safePurchaseOrders.filter(o => o.status === 'Chờ giao');
        const purchasedOrders = safePurchaseOrders.filter(o => o.status === 'Đã nhận');
        const canceledOrders = safePurchaseOrders.filter(o => o.status === 'Đã hủy');

        const totalSpent = purchasedOrders.reduce((sum, order) => {
            const orderTotal = order.items.reduce((sumCost, item) => sumCost + (item.price * item.variants.reduce((vSum, v) => vSum + v.quantity, 0)), 0);
            return sum + orderTotal;
        }, 0);

        return {
            pendingCount: pendingOrders.length,
            purchasedCount: purchasedOrders.length,
            canceledCount: canceledOrders.length,
            totalSpent: totalSpent,
        };
    }, [safePurchaseOrders]);

    const suppliersWithStats = useMemo(() => {
        if (!safeSuppliers) return [];
        return safeSuppliers.map(supplier => {
            const supplierOrders = safePurchaseOrders.filter(o => o.supplierId === supplier.id);
            const purchased = supplierOrders.filter(o => o.status === 'Đã nhận');
            const spent = purchased.reduce((sum, order) => {
                const orderTotal = order.items.reduce((sumCost, item) => sumCost + (item.price * item.variants.reduce((vSum, v) => vSum + v.quantity, 0)), 0);
                return sum + orderTotal;
            }, 0);

            return {
                ...supplier,
                stats: {
                    pendingCount: supplierOrders.filter(o => o.status === 'Chờ giao').length,
                    purchasedCount: purchased.length,
                    canceledCount: supplierOrders.filter(o => o.status === 'Đã hủy').length,
                    totalSpent: spent,
                }
            };
        });
    }, [safeSuppliers, safePurchaseOrders]);


    const handleAddSupplier = () => {
        setEditingSupplier(null);
        setIsModalOpen(true);
    };

    const handleEditSupplier = (supplier: Supplier) => {
        setEditingSupplier(supplier);
        setIsModalOpen(true);
    };

    const handleDeleteSupplier = (supplierId: string) => {
        onDelete(supplierId);
    };

    const handleSaveSupplier = async (supplierData: Supplier) => {
        try {
            await onSave(supplierData);
            setIsModalOpen(false);
        } catch (error) {
            console.error('[Suppliers] Failed to save supplier:', error);
            // Don't close modal on error so user can retry
        }
    };

    const handleShowHistory = (supplier: Supplier, type: HistoryType) => {
        setHistoryModalState({ isOpen: true, supplier, type });
    };

    // --- Filtering Logic ---
    const filteredAndSortedSuppliers = useMemo(() => {
        let result = suppliersWithStats;

        // 1. Search
        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            result = result.filter(s =>
                (s.name || '').toLowerCase().includes(lowerTerm) ||
                (s.phone || '').includes(lowerTerm)
            );
        }

        // 2. Filter Category
        if (filterCategory !== 'All') {
            result = result.filter(s =>
                (s.suppliedItems || []).some(i =>
                    i.category === filterCategory ||
                    (i.category === 'Khác' && i.customCategoryName === filterCategory)
                )
            );
        }

        // 3. Sort (Default is Spent Descending)
        result.sort((a, b) => {
            if (sortOrder === 'spent_desc') {
                // Primary: Spent Desc, Secondary: Name Asc
                if (b.stats.totalSpent !== a.stats.totalSpent) {
                    return b.stats.totalSpent - a.stats.totalSpent;
                }
                return (a.name || '').localeCompare(b.name || '');
            }
            if (sortOrder === 'name_asc') return (a.name || '').localeCompare(b.name || '');
            if (sortOrder === 'name_desc') return (b.name || '').localeCompare(a.name || '');
            return 0;
        });

        return result;
    }, [suppliersWithStats, searchTerm, filterCategory, sortOrder]);

    // Extract all unique categories for filter
    const allCategories = useMemo(() => {
        const cats = new Set<string>();
        safeSuppliers.forEach(s => {
            s.suppliedItems.forEach(i => {
                cats.add(i.category === 'Khác' ? (i.customCategoryName || 'Khác') : i.category);
            });
        });
        return Array.from(cats).sort();
    }, [safeSuppliers]);

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="space-y-6">
            {isModalOpen && (
                <SupplierModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveSupplier}
                    supplier={editingSupplier}
                />
            )}
            {historyModalState.isOpen && historyModalState.supplier && (
                <SupplierHistoryModal
                    isOpen={historyModalState.isOpen}
                    onClose={() => setHistoryModalState({ isOpen: false, supplier: null, type: 'purchased' })}
                    supplier={historyModalState.supplier}
                    orders={safePurchaseOrders}
                    type={historyModalState.type}
                    staffMap={staffMap}
                />
            )}
            <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-app-primary">Quản Lý Nhà Cung Cấp</h3>
                <button
                    onClick={handleAddSupplier}
                    className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors"
                >
                    + Thêm mới
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <TotalStatCard
                    label="Tổng đơn chờ giao"
                    value={totalStats.pendingCount.toLocaleString('vi-VN')}
                    colorClass="bg-yellow-500"
                    icon={<ClockIcon />}
                />
                <TotalStatCard
                    label="Tổng đơn đã mua"
                    value={totalStats.purchasedCount.toLocaleString('vi-VN')}
                    colorClass="bg-green-500"
                    icon={<ArchiveBoxIcon />}
                />
                <TotalStatCard
                    label="Tổng đơn đã hủy"
                    value={totalStats.canceledCount.toLocaleString('vi-VN')}
                    colorClass="bg-red-500"
                    icon={<XCircleIcon />}
                />
                <TotalStatCard
                    label="Tổng chi tiêu"
                    value={`${totalStats.totalSpent.toLocaleString('vi-VN')} đ`}
                    colorClass="bg-blue-500"
                    icon={<BanknotesIcon />}
                />
            </div>

            {/* Filter Bar */}
            <div className="bg-app-card p-4 rounded-lg border border-app shadow-sm">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-grow">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Tìm kiếm</label>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Tên NCC, SĐT..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className={`${inputClass} pl-9`}
                            />
                            <SearchIcon className="h-4 w-4 text-gray-400 absolute left-3 top-2.5" />
                        </div>
                    </div>
                    <div className="min-w-[180px]">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Nhóm hàng</label>
                        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className={inputClass}>
                            <option value="All">Tất cả</option>
                            {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div className="min-w-[180px]">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Sắp xếp</label>
                        <select value={sortOrder} onChange={e => setSortOrder(e.target.value as any)} className={inputClass}>
                            <option value="spent_desc">Chi tiêu nhiều nhất</option>
                            <option value="name_asc">Tên (A-Z)</option>
                            <option value="name_desc">Tên (Z-A)</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="space-y-8">
                {/* FLAT LIST RENDERED BY RANK */}
                {filteredAndSortedSuppliers.length > 0 ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                        {filteredAndSortedSuppliers.map((supplier, index) => (
                            <SupplierCard
                                key={supplier.id}
                                supplier={supplier}
                                onEdit={handleEditSupplier}
                                onDelete={handleDeleteSupplier}
                                onShowHistory={handleShowHistory}
                                rank={index + 1} // Pass rank index
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 bg-app-card rounded-lg border-2 border-dashed border-app">
                        <p className="text-app-secondary">Không tìm thấy nhà cung cấp nào phù hợp.</p>
                        {safeSuppliers.length === 0 && <p className="text-sm text-app-secondary mt-2">Bắt đầu bằng cách nhấn nút "+ Thêm mới".</p>}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Suppliers;
