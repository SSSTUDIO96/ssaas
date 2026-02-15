
import React, { useState, useMemo } from 'react';
import { InventoryItem, Contract, ComboPackage } from '../../../types';
import { ClockIcon, CalendarDaysIcon, CheckBadgeIcon } from '../../contracts/components/shared/Icons';
import { useContracts } from '../../../contexts/AppContext';
import { formatContractDisplayId } from '../../../utils/textUtils';

interface UsageGroupDetail {
    contractId: string;
    customerName: string;
    pickupDate: string;
    returnDate: string;
    totalQty: number;
    sizeBreakdown: string;
    isTentative?: boolean;
    eventDate?: string;
    purpose: string;
    startTime?: string;
    endTime?: string;
    // New fields for Concept
    type?: string;
    shootId?: string; // For concept shoots
    // New context for resolving source
    focusContext?: any;
    variantIds: string[]; // Track variant IDs to lookup specific item details in contract
}

const getPurposeBadge = (purpose: string, sourceInfo?: { type: string; label: string }) => {
    let colorClass = 'bg-gray-100 text-gray-800 border-gray-200';
    if (purpose.includes('Studio')) colorClass = 'bg-blue-50 text-blue-700 border-blue-200';
    else if (purpose.includes('Ăn Hỏi')) colorClass = 'bg-pink-50 text-pink-700 border-pink-200';
    else if (purpose.includes('Cưới')) colorClass = 'bg-red-50 text-red-700 border-red-200';
    else if (purpose.includes('Chụp mẫu') || purpose.includes('Concept')) colorClass = 'bg-purple-50 text-purple-700 border-purple-200';
    else if (purpose.includes('Thuê lẻ')) colorClass = 'bg-teal-50 text-teal-700 border-teal-200';

    return (
        <div className="flex flex-col items-start gap-1">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${colorClass}`}>
                {purpose}
            </span>
            {sourceInfo && (
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${sourceInfo.type === 'upgrade' ? 'bg-orange-100 text-orange-700' :
                    sourceInfo.type === 'extra' ? 'bg-violet-100 text-violet-700' :
                        'bg-green-100 text-green-700'
                    }`}>
                    {sourceInfo.label}
                </span>
            )}
        </div>
    );
};

export const UsageDetailListModal: React.FC<{ isOpen: boolean; onClose: () => void; type: 'past' | 'future'; item: InventoryItem; }> = ({ isOpen, onClose, type, item }) => {
    const { contracts } = useContracts();
    const [filterSize, setFilterSize] = useState('all');
    const [dateRange, setDateRange] = useState({ start: '', end: '' });

    if (!isOpen) return null;
    const records = type === 'past' ? item.usageHistory.past : item.usageHistory.future;
    const availableSizes = useMemo(() => ['all', ...Array.from(new Set(item.variants.map(v => v.size || 'N/A'))).sort()], [item]);

    // Helper to resolve usage source details (Upgrade/Package/Extra)
    const resolveSourceInfo = (contractId: string, focusContext: any, variantIds: string[]) => {
        const contract = contracts.find(c => c.id === contractId);
        if (!contract || !focusContext) return null;

        const mainItem = contract.items.find(i => i.type === 'Gói Combo');

        if (focusContext.type === 'eventDay' && mainItem?.studioWeddingDetails) {
            const dayKey = focusContext.dayKey as 'engagementDay' | 'weddingDay';
            const day = mainItem.studioWeddingDetails[dayKey];
            if (!day) return null;

            // Check if ANY of the variants in this group are Extra Rentals
            const isExtra = day.costumes.extraRentals?.some((r: any) => r.inventoryItemId === item.id && variantIds.includes(r.variantId));
            if (isExtra) return { type: 'extra', label: 'Thuê thêm' };

            // Check if ANY are Bride items -> Check Upgrade
            const isBride = day.costumes.bride?.items?.some((r: any) => r.inventoryItemId === item.id && variantIds.includes(r.variantId));
            if (isBride) {
                const pkg = mainItem.item as ComboPackage;
                const limit = (pkg.eventDays as any)?.[dayKey === 'engagementDay' ? 'engagement' : 'wedding']?.maxBrideDressValue || 0;
                // Check if price > limit
                if (limit > 0 && item.rentalPrice > limit) {
                    const diff = item.rentalPrice - limit;
                    return { type: 'upgrade', label: `Nâng cấp (+${(diff).toLocaleString()}đ)` };
                }
                return { type: 'package', label: 'Trong gói' };
            }

            // Default to Package for Groom/Others
            return { type: 'package', label: 'Trong gói' };
        }

        return null;
    };


    const groupedUsage = useMemo(() => {
        const filteredRecords = records.filter(record => {
            const recordDate = new Date(record.startDate);
            if (dateRange.start && recordDate < new Date(dateRange.start)) return false;
            if (dateRange.end && recordDate > new Date(dateRange.end + 'T23:59:59')) return false;
            if (filterSize !== 'all') {
                const variant = item.variants.find(v => v.id === record.variantId);
                if ((variant?.size || 'N/A') !== filterSize) return false;
            }
            return true;
        });

        const groups: Record<string, UsageGroupDetail> = {};
        filteredRecords.forEach(record => {
            // Group by Contract + Purpose + Date + Time to combine variants used in the same event
            // Include StartTime in key to distinguish different shoots on same day
            const groupKey = `${record.contractId}-${record.purpose}-${record.startDate}-${record.focusContext?.startTime || ''}`;

            if (!groups[groupKey]) {
                groups[groupKey] = {
                    contractId: record.contractId,
                    customerName: record.customerName,
                    pickupDate: record.startDate,
                    returnDate: record.endDate,
                    totalQty: 0,
                    sizeBreakdown: '',
                    isTentative: record.focusContext?.isTentative,
                    eventDate: record.focusContext?.eventDate,
                    purpose: record.purpose,
                    startTime: record.focusContext?.startTime,
                    endTime: record.focusContext?.endTime,
                    type: record.focusContext?.type,
                    shootId: record.focusContext?.shootId,
                    focusContext: record.focusContext,
                    variantIds: []
                };
            }
            groups[groupKey].totalQty += 1;
            groups[groupKey].variantIds.push(record.variantId);
        });

        // Calculate size breakdown for each group
        Object.keys(groups).forEach(key => {
            const group = groups[key];
            // Filter source records again to count sizes for this group
            const groupRecords = filteredRecords.filter(r =>
                r.contractId === group.contractId &&
                r.purpose === group.purpose &&
                r.startDate === group.pickupDate &&
                r.focusContext?.startTime === group.startTime
            );
            const sizeCounts: Record<string, number> = {};
            groupRecords.forEach(r => {
                const variant = item.variants.find(v => v.id === r.variantId);
                const size = variant?.size || 'N/A';
                sizeCounts[size] = (sizeCounts[size] || 0) + 1;
            });
            groups[key].sizeBreakdown = Object.entries(sizeCounts).map(([size, count]) => `${count} size ${size}`).join(', ');
        });

        return Object.values(groups).sort((a, b) => new Date(a.pickupDate).getTime() - new Date(b.pickupDate).getTime());
    }, [records, item, filterSize, dateRange]);

    const renderTimeInfo = (usage: UsageGroupDetail) => {
        // Format dates
        const startDateStr = new Date(usage.pickupDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const endDateStr = new Date(usage.returnDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

        // CASE 1: Specific Time (Studio Shoot / Concept Shoot)
        // If type is shootDay or conceptShoot, display date and time slot
        if (usage.type === 'shootDay' || usage.type === 'conceptShoot') {
            return (
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-1 text-sm">
                        <CalendarDaysIcon className="h-4 w-4 text-app-secondary" />
                        <span className="font-semibold text-app-primary">{startDateStr}</span>
                    </div>
                    {usage.startTime && usage.endTime ? (
                        <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded border border-blue-100 dark:border-blue-800 w-fit">
                            <ClockIcon className="h-3.5 w-3.5 text-blue-600" />
                            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                                {usage.startTime.slice(0, 5)} - {usage.endTime.slice(0, 5)}
                            </span>
                        </div>
                    ) : (
                        <span className="text-xs text-gray-500 italic">Cả ngày</span>
                    )}
                    {usage.type === 'conceptShoot' && (
                        <div className="text-[10px] text-purple-600 mt-1 font-medium">Lịch chụp mẫu</div>
                    )}
                </div>
            );
        }

        // CASE 2: Event / Rental (Date Range: Pickup -> Use -> Return)
        return (
            <div className="flex flex-col text-xs space-y-1 bg-gray-50 dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                    <span className="text-gray-500 font-medium w-10">Lấy:</span>
                    <span className="font-semibold text-app-primary">{startDateStr}</span>
                </div>
                {usage.eventDate && (
                    <div className="flex items-center justify-between text-blue-600 border-y border-dashed border-blue-200 py-0.5 my-0.5">
                        <span className="w-10 font-bold">Dùng:</span>
                        <span className="font-bold">{new Date(usage.eventDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                    </div>
                )}
                <div className="flex items-center justify-between">
                    <span className="text-gray-500 font-medium w-10">Trả:</span>
                    <span className="font-semibold text-app-primary">{endDateStr}</span>
                </div>
            </div>
        );
    };

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[90] flex justify-center items-center p-4" onClick={(e) => { e.stopPropagation(); onClose(); }}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center bg-app-bg/50">
                    <div>
                        <h3 className="text-lg font-bold text-app-primary">Lịch sử sử dụng {type === 'past' ? 'Đã qua' : 'Sắp tới'}</h3>
                        <p className="text-sm text-app-secondary font-medium">{item.name}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-3 border-b border-app bg-gray-50 dark:bg-gray-900/50 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Lọc theo Size</label>
                        <select value={filterSize} onChange={e => setFilterSize(e.target.value)} className={inputClass}>
                            <option value="all">Tất cả Size</option>
                            {availableSizes.filter(s => s !== 'all').map(size => (<option key={size} value={size}>Size {size}</option>))}
                        </select>
                    </div>
                    <div className="sm:col-span-2">
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Khoảng thời gian</label>
                        <div className="flex items-center gap-2">
                            <input type="date" value={dateRange.start} onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))} className={inputClass} />
                            <span className="text-gray-400">➜</span>
                            <input type="date" value={dateRange.end} onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))} className={inputClass} />
                        </div>
                    </div>
                </div>

                <div className="p-0 overflow-y-auto flex-grow">
                    {groupedUsage.length > 0 ? (
                        <table className="w-full text-sm text-left">
                            <thead className="bg-white dark:bg-gray-800 border-b border-app sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th className="p-3 font-semibold text-gray-600 dark:text-gray-300 w-[30%]">Khách hàng / Hợp đồng</th>
                                    <th className="p-3 font-semibold text-gray-600 dark:text-gray-300 w-[20%]">Mục đích</th>
                                    <th className="p-3 font-semibold text-gray-600 dark:text-gray-300 w-[25%]">Thời gian chi tiết</th>
                                    <th className="p-3 font-semibold text-gray-600 dark:text-gray-300 text-center w-[10%]">SL</th>
                                    <th className="p-3 font-semibold text-gray-600 dark:text-gray-300 w-[15%]">Chi tiết</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app">
                                {groupedUsage.map((usage, idx) => {
                                    // Lookup Contract to get full Zalo Name
                                    const contract = contracts.find(c => c.id === usage.contractId);
                                    // Display Zalo Group Name if available, else Customer Name
                                    const displayName = contract?.zaloGroup?.name || usage.customerName;

                                    // Resolve Source Info (Package vs Upgrade vs Extra)
                                    const sourceInfo = resolveSourceInfo(usage.contractId, usage.focusContext, usage.variantIds);

                                    // Determine Concept Label
                                    const conceptLabel = (usage.type === 'shootDay' && usage.focusContext?.conceptIndex !== undefined)
                                        ? `(Concept ${usage.focusContext.conceptIndex + 1})`
                                        : '';

                                    return (
                                        <tr key={`${usage.contractId}-${idx}`} className="hover:bg-app-hover transition-colors">
                                            <td className="p-3 align-top">
                                                <div className="font-normal text-blue-600 dark:text-blue-400 text-xs md:text-sm">
                                                    {displayName}
                                                </div>
                                                {/* Logic to distinguish Contracts vs Shoots */}
                                                {usage.type === 'conceptShoot' ? (
                                                    <span className="inline-block mt-1 px-1.5 py-0.5 bg-purple-100 dark:bg-purple-900/50 rounded text-[10px] font-mono text-purple-700 dark:text-purple-300">
                                                        SHOOT: {usage.shootId || usage.contractId}
                                                    </span>
                                                ) : usage.contractId !== 'Chụp mẫu' && (
                                                    <span className="inline-block mt-1 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px] font-mono text-gray-500">
                                                        {formatContractDisplayId(contract, usage.contractId)}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3 align-top">
                                                {getPurposeBadge(usage.purpose, sourceInfo || undefined)}
                                                {/* Display Concept Info Below Badge */}
                                                {conceptLabel && (
                                                    <span className="text-[10px] text-gray-500 font-bold mt-1 block">
                                                        {conceptLabel}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-3 align-top">
                                                {renderTimeInfo(usage)}
                                            </td>
                                            <td className="p-3 text-center align-top">
                                                <span className="font-bold text-lg bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md">{usage.totalQty}</span>
                                            </td>
                                            <td className="p-3 align-top text-xs text-app-secondary">
                                                {usage.sizeBreakdown}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                            <CalendarDaysIcon className="w-12 h-12 mb-3 opacity-20" />
                            <p>Không có dữ liệu phù hợp với bộ lọc.</p>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-app flex justify-end bg-gray-50 dark:bg-gray-900/50">
                    <button onClick={onClose} className="px-6 py-2 bg-white border border-gray-300 hover:bg-gray-100 dark:bg-gray-800 dark:border-gray-600 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg text-sm font-semibold transition-colors shadow-sm">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UsageDetailListModal;
