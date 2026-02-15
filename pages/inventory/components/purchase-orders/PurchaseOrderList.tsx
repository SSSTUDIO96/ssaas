
import React, { useState, useMemo } from 'react';
import { PurchaseOrder, Supplier, Staff } from '../../../../types';
import { calculatePOValue } from '../../../../utils/financialUtils';
import { TruckIcon, ArchiveBoxIcon, SearchIcon, FilterIcon, CalendarDaysIcon, TrashIcon, LinkIcon, CheckBadgeIcon, PencilIcon, BanknotesIcon } from '../../../contracts/components/shared/Icons';

interface PurchaseOrderListProps {
    purchaseOrders: PurchaseOrder[];
    suppliers: Supplier[];
    staffList: Staff[];
    activeTab: 'delivery' | 'history';
    setActiveTab: (tab: 'delivery' | 'history') => void;
    onReceive: (order: PurchaseOrder) => void;
    onImport: (order: PurchaseOrder) => void;
    onViewDetail: (order: PurchaseOrder) => void;
    onEdit: (order: PurchaseOrder) => void;
    onDelete?: (id: string) => void;
}

const getStatusBadge = (status: string, isImported?: boolean) => {
    switch (status) {
        case 'Chờ phê duyệt': return <span className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 px-2 py-0.5 rounded text-[10px] font-bold border border-blue-200">Chờ duyệt</span>;
        case 'Chờ giao': return <span className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 px-2 py-0.5 rounded text-[10px] font-bold border border-yellow-200 flex items-center gap-1"><TruckIcon className="h-3 w-3" /> Đang giao</span>;
        case 'Đã nhận':
            if (isImported) return <span className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 px-2 py-0.5 rounded text-[10px] font-bold border border-green-200 flex items-center gap-1"><CheckBadgeIcon className="h-3 w-3" /> Hoàn tất</span>;
            return <span className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300 px-2 py-0.5 rounded text-[10px] font-bold border border-orange-200 flex items-center gap-1 animate-pulse"><ArchiveBoxIcon className="h-3 w-3" /> Chờ nhập kho</span>;
        case 'Đã hủy': return <span className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 px-2 py-0.5 rounded text-[10px] font-bold border border-red-200">Đã hủy</span>;
    }
};

const formatDate2Digit = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

const PurchaseOrderList: React.FC<PurchaseOrderListProps> = ({
    purchaseOrders,
    suppliers,
    staffList,
    activeTab,
    setActiveTab,
    onReceive,
    onImport,
    onViewDetail,
    onEdit,
    onDelete
}) => {
    // Filters State
    const [searchTerm, setSearchTerm] = useState('');
    const [supplierFilter, setSupplierFilter] = useState('');
    const [dateFilterType, setDateFilterType] = useState<'month' | 'quarter' | 'year' | 'custom' | 'all'>('month');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [selectedQuarter, setSelectedQuarter] = useState('1');
    const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | 'imported' | 'pending_import' | 'cancelled'>('all');

    const staffMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);
    const supplierMap = useMemo(() => new Map(suppliers.map(s => [s.id, s])), [suppliers]);

    // Effective Date Range
    const effectiveDateRange = useMemo(() => {
        let start: Date | null = null;
        let end: Date | null = null;

        if (dateFilterType === 'all') {
            return { start: null, end: null };
        } else if (dateFilterType === 'month') {
            const [y, m] = selectedMonth.split('-').map(Number);
            start = new Date(y, m - 1, 1);
            end = new Date(y, m, 0); end.setHours(23, 59, 59, 999);
        } else if (dateFilterType === 'quarter') {
            const y = Number(selectedYear);
            const q = Number(selectedQuarter);
            start = new Date(y, (q - 1) * 3, 1);
            end = new Date(y, q * 3, 0); end.setHours(23, 59, 59, 999);
        } else if (dateFilterType === 'year') {
            const y = Number(selectedYear);
            start = new Date(y, 0, 1);
            end = new Date(y, 11, 31); end.setHours(23, 59, 59, 999);
        } else if (dateFilterType === 'custom') {
            if (customStartDate) start = new Date(customStartDate);
            if (customEndDate) {
                end = new Date(customEndDate);
                end.setHours(23, 59, 59, 999);
            }
        }
        return { start, end };
    }, [dateFilterType, selectedMonth, selectedQuarter, selectedYear, customStartDate, customEndDate]);

    const filteredPurchaseOrders = useMemo(() => {
        return purchaseOrders.filter(order => {
            // Tab Logic
            if (activeTab === 'delivery') {
                if (order.status !== 'Chờ giao') return false;
            } else {
                if (order.status !== 'Đã nhận' && order.status !== 'Đã hủy') return false;

                // History Sub-filters
                if (historyStatusFilter === 'imported' && (!order.isInventoryImported || order.status === 'Đã hủy')) return false;
                if (historyStatusFilter === 'pending_import' && (order.isInventoryImported || order.status !== 'Đã nhận')) return false;
                if (historyStatusFilter === 'cancelled' && order.status !== 'Đã hủy') return false;
            }

            // Search Term
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                const hasMatchingItem = order.items.some(i => i.name.toLowerCase().includes(term));
                if (!order.id.toLowerCase().includes(term) && !hasMatchingItem) return false;
            }

            // Supplier
            if (supplierFilter && order.supplierId !== supplierFilter) return false;

            // Date Filter
            const orderDate = new Date(order.orderDate);
            if (effectiveDateRange.start && orderDate < effectiveDateRange.start) return false;
            if (effectiveDateRange.end && orderDate > effectiveDateRange.end) return false;

            return true;
        }).sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
    }, [purchaseOrders, activeTab, historyStatusFilter, searchTerm, supplierFilter, effectiveDateRange]);

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] text-xs p-2 text-app-primary";

    return (
        <div className="bg-app-card rounded-lg shadow-sm border border-app">
            {/* Tabs */}
            <div className="flex border-b border-app">
                <button
                    onClick={() => setActiveTab('delivery')}
                    className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'delivery' ? 'border-yellow-500 text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
                >
                    <TruckIcon className="h-4 w-4" />
                    Đang chờ giao ({purchaseOrders.filter(o => o.status === 'Chờ giao').length})
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={`flex-1 py-3 text-sm font-bold border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'history' ? 'border-green-500 text-green-600 bg-green-50 dark:bg-green-900/20' : 'border-transparent text-gray-500 hover:bg-gray-50'}`}
                >
                    <ArchiveBoxIcon className="h-4 w-4" />
                    Lịch sử nhập hàng ({purchaseOrders.filter(o => o.status === 'Đã nhận' || o.status === 'Đã hủy').length})
                </button>
            </div>

            {/* Filters */}
            <div className="p-4 border-b border-app bg-app-bg/30 flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="relative flex-grow max-w-sm">
                        <input type="text" placeholder="Mã đơn, Tên SP..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClass + " pl-8"} />
                        <SearchIcon className="h-4 w-4 text-gray-400 absolute left-2.5 top-2.5" />
                    </div>

                    <div className="flex items-center bg-white dark:bg-gray-800 rounded-md border border-app p-1 shadow-sm">
                        <select value={dateFilterType} onChange={e => setDateFilterType(e.target.value as any)} className="bg-transparent border-none text-xs font-bold focus:ring-0 cursor-pointer text-app-primary py-1 pl-2 pr-6">
                            <option value="month">Theo Tháng</option>
                            <option value="quarter">Theo Quý</option>
                            <option value="year">Theo Năm</option>
                            <option value="all">Tất cả</option>
                            <option value="custom">Tùy chọn</option>
                        </select>
                        <div className="w-px h-6 bg-gray-300 mx-2"></div>

                        {dateFilterType === 'month' && (
                            <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary" />
                        )}

                        {dateFilterType === 'quarter' && (
                            <div className="flex gap-2 px-1">
                                <select value={selectedQuarter} onChange={e => setSelectedQuarter(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                    <option value="1">Quý 1</option>
                                    <option value="2">Quý 2</option>
                                    <option value="3">Quý 3</option>
                                    <option value="4">Quý 4</option>
                                </select>
                                <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                        )}

                        {dateFilterType === 'year' && (
                            <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        )}

                        {dateFilterType === 'custom' && (
                            <div className="flex items-center gap-1 px-1">
                                <input type="date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary w-24" />
                                <span className="text-gray-400">-</span>
                                <input type="date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary w-24" />
                            </div>
                        )}
                    </div>

                    <div>
                        <select value={supplierFilter} onChange={e => setSupplierFilter(e.target.value)} className={inputClass}>
                            <option value="">Tất cả NCC</option>
                            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} {s.type === 'ecommerce' ? '(Sàn)' : ''}</option>)}
                        </select>
                    </div>
                </div>

                {/* Status Filter for History Tab */}
                {activeTab === 'history' && (
                    <div className="flex items-center gap-2">
                        <FilterIcon className="h-4 w-4 text-gray-500" />
                        <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-0.5">
                            <button onClick={() => setHistoryStatusFilter('all')} className={`px-3 py-1 text-xs rounded-md transition-colors ${historyStatusFilter === 'all' ? 'bg-white shadow text-app-primary' : 'text-gray-500 hover:text-gray-700'}`}>Tất cả</button>
                            <button onClick={() => setHistoryStatusFilter('pending_import')} className={`px-3 py-1 text-xs rounded-md transition-colors ${historyStatusFilter === 'pending_import' ? 'bg-white shadow text-orange-600' : 'text-gray-500 hover:text-gray-700'}`}>Chờ nhập kho</button>
                            <button onClick={() => setHistoryStatusFilter('imported')} className={`px-3 py-1 text-xs rounded-md transition-colors ${historyStatusFilter === 'imported' ? 'bg-white shadow text-green-600' : 'text-gray-500 hover:text-gray-700'}`}>Hoàn tất (Đã nhập)</button>
                            <button onClick={() => setHistoryStatusFilter('cancelled')} className={`px-3 py-1 text-xs rounded-md transition-colors ${historyStatusFilter === 'cancelled' ? 'bg-white shadow text-red-600' : 'text-gray-500 hover:text-gray-700'}`}>Đã hủy</button>
                        </div>
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-app-bg/50 border-b border-app sticky top-0 z-10 bg-white dark:bg-gray-900 shadow-sm">
                        <tr>
                            <th className="px-6 py-3 w-[150px]">Mã đơn</th>
                            <th className="px-6 py-3">Ngày đặt</th>
                            {activeTab === 'history' && (
                                <>
                                    <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800">Ngày nhận</th>
                                    <th className="px-6 py-3 bg-gray-50 dark:bg-gray-800 whitespace-nowrap font-bold">Người nhận</th>
                                </>
                            )}
                            <th className="px-6 py-3">Nhà cung cấp</th>
                            <th className="px-6 py-3 w-[25%]">Chi tiết mặt hàng</th>
                            <th className="px-6 py-3 text-right">Tổng tiền</th>
                            <th className="px-6 py-3 text-center">Trạng thái</th>
                            <th className="px-6 py-3 text-center">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {filteredPurchaseOrders.map(order => {
                            const supplier = supplierMap.get(order.supplierId);
                            const supplierName = supplier?.name || 'Unknown';
                            const { totalAmount: totalCost } = calculatePOValue(order);
                            const receiverName = order.receiverId ? (staffMap.get(order.receiverId) || 'Unknown') : '---';
                            const totalPaid = (order.deposit || 0) + (order.finalPayment || 0);
                            const remainingDebt = totalCost - totalPaid;

                            return (
                                <tr key={order.id} className="hover:bg-app-hover">
                                    <td className="px-6 py-4 font-mono font-bold text-blue-600 cursor-pointer whitespace-nowrap" onClick={() => onViewDetail(order)}>{order.id}</td>
                                    <td className="px-6 py-4">{formatDate2Digit(order.orderDate)}</td>

                                    {activeTab === 'history' && (
                                        <>
                                            <td className="px-6 py-4 font-mono text-gray-500 bg-gray-50/30 dark:bg-gray-800/30">
                                                {order.receiptDate ? formatDate2Digit(order.receiptDate) : '---'}
                                            </td>
                                            <td className="px-6 py-4 font-bold whitespace-nowrap text-gray-800 dark:text-gray-200 bg-gray-50/30 dark:bg-gray-800/30">
                                                {receiverName}
                                            </td>
                                        </>
                                    )}

                                    <td className="px-6 py-4 font-medium text-app-primary">
                                        {supplierName}
                                        {supplier?.type === 'ecommerce' && (
                                            <div className="text-[10px] text-gray-500 mt-1">
                                                {order.platformOrderCode && <span>Mã sàn: {order.platformOrderCode}</span>}
                                                {order.productLink && (
                                                    <a href={order.productLink} target="_blank" rel="noreferrer" className="block text-blue-500 hover:underline flex items-center gap-1">
                                                        <LinkIcon className="h-3 w-3" /> Link SP
                                                    </a>
                                                )}
                                            </div>
                                        )}
                                    </td>

                                    <td className="px-6 py-4">
                                        <div className="max-h-24 overflow-y-auto custom-scrollbar pr-2 space-y-2">
                                            {order.items.map((item, idx) => {
                                                const hasGender = item.variants.some(v => (v as any).gender);
                                                const totalVarQty = item.variants.reduce((s, v) => s + v.quantity, 0);
                                                const itemQty = hasGender ? totalVarQty / 2 : totalVarQty;

                                                let sizeDetails = '';
                                                if (hasGender) {
                                                    const males = item.variants.filter(v => (v as any).gender === 'male');
                                                    const females = item.variants.filter(v => (v as any).gender === 'female');
                                                    sizeDetails = `Size Nam: ${males.map(v => `${v.quantity}x${v.size}`).join(', ')} | Size Nữ: ${females.map(v => `${v.quantity}x${v.size}`).join(', ')}`;
                                                } else {
                                                    sizeDetails = item.variants.map(v => `${v.quantity} size ${v.size || 'FS'}`).join(', ');
                                                }

                                                return (
                                                    <div key={idx} className="text-xs border-b border-dashed border-gray-200 last:border-0 pb-1 last:pb-0">
                                                        <div className="flex justify-between items-start">
                                                            <span className="font-bold text-gray-800 dark:text-gray-200">{item.name}</span>
                                                            <span className="font-mono text-gray-500">x{itemQty}{hasGender ? ' (Cặp)' : ''}</span>
                                                        </div>
                                                        <div className="text-[10px] text-gray-500 overflow-hidden flex flex-col gap-0.5">
                                                            <span className="italic truncate" title={sizeDetails}>{sizeDetails}</span>
                                                            {item.color && <span>• {item.color}</span>}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <div className="flex gap-1 mt-2">
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold uppercase ${order.orderType === 'asset' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                                                {order.orderType === 'asset' ? 'Tài sản' : 'Tiêu hao'}
                                            </span>
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold uppercase ${order.origin === 'foreign' ? 'bg-pink-50 text-pink-700 border-pink-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                                {order.origin === 'foreign' ? 'Nhập khẩu' : 'Trong nước'}
                                            </span>
                                        </div>
                                    </td>

                                    <td className="px-6 py-4 text-right">
                                        <span className="font-mono font-bold block">{totalCost.toLocaleString('vi-VN')} đ</span>
                                        {remainingDebt > 0 && (
                                            <span className="text-[10px] text-red-500 font-bold block mt-1">Nợ: {remainingDebt.toLocaleString('vi-VN')}</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-center">{getStatusBadge(order.status, order.isInventoryImported)}</td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            {order.status === 'Chờ giao' && (
                                                <button onClick={() => onReceive(order)} className="text-xs bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1.5 rounded shadow-sm font-bold transition-colors">
                                                    Nhận hàng
                                                </button>
                                            )}

                                            {/* Button Thanh toán nợ - Show if Received AND Debt > 0 */}
                                            {order.status === 'Đã nhận' && remainingDebt > 0 && (
                                                <button onClick={() => onReceive(order)} className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded shadow-sm font-bold transition-colors flex items-center gap-1">
                                                    <BanknotesIcon className="h-3 w-3" /> Thanh toán
                                                </button>
                                            )}

                                            {order.status === 'Đã nhận' && !order.isInventoryImported && (
                                                <button onClick={() => onImport(order)} className="text-xs bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded shadow-sm font-bold transition-colors animate-pulse">
                                                    Nhập kho
                                                </button>
                                            )}
                                            {order.status === 'Đã nhận' && order.isInventoryImported && (
                                                <>
                                                    <button onClick={() => onViewDetail(order)} className="text-xs text-blue-600 hover:underline">Chi tiết</button>
                                                    <button onClick={() => onEdit(order)} className="text-gray-400 hover:text-blue-500 p-1"><PencilIcon className="h-4 w-4" /></button>
                                                </>
                                            )}
                                            {order.status === 'Đã hủy' && (
                                                <span className="text-xs text-gray-400 italic">Đã hủy</span>
                                            )}

                                            {onDelete && (
                                                <button
                                                    onClick={() => {
                                                        const confirmMsg = order.isInventoryImported
                                                            ? 'CẢNH BÁO: Đơn hàng này đã được nhập kho. Việc xóa sẽ đồng thời xóa toàn bộ sản phẩm trong kho được nhập từ đơn này. Bạn có chắc chắn không?'
                                                            : 'Bạn có chắc chắn muốn xóa đơn hàng này và toàn bộ dữ liệu liên quan không?';

                                                        if (window.confirm(confirmMsg)) {
                                                            onDelete(order.id);
                                                        }
                                                    }}
                                                    className="text-gray-400 hover:text-red-600 p-1 transition-colors"
                                                    title="Xóa đơn hàng & Dữ liệu liên quan"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredPurchaseOrders.length === 0 && (
                            <tr><td colSpan={activeTab === 'history' ? 9 : 7} className="text-center p-8 italic text-gray-500">Không tìm thấy đơn hàng nào.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default PurchaseOrderList;
