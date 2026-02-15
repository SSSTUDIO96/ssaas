import React, { useMemo } from 'react';
import { Contract, SelectedItemCostume, InventoryItem } from '../../../../types';
import { XMarkIcon, ClockIcon, ArchiveBoxIcon, ExclamationTriangleIcon, DocumentTextIcon } from '../shared/Icons';

type StatusGroupedItem = {
    id: string;
    name: string;
    code: string;
    totalQty: number;
    sizeCounts: Record<string, number>;
    roles: Set<string>;
    locations: Set<string>;
    usageContext?: string;
    unavailableDetails?: string;
    returnInfo?: string;
    notes: Set<string>; 
    deferredInfo?: { date: string, deposit: number }[]; // New field for deferred return info
    compensationInfo?: { amount: number, reason: string }[]; // New field for compensation
};

const getStatusColor = (status: string) => {
    if (status === 'Đã trả (Hỏng)') return 'bg-red-100 text-red-800 border-red-200';
    if (status === 'Đã trả (Mất)') return 'bg-gray-700 text-white border-gray-800';
    if (status === 'Đã trả (Bẩn)') return 'bg-orange-100 text-orange-800 border-orange-200';

    switch (status) {
        case 'Chưa chuẩn bị': return 'bg-red-100 text-red-800 border-red-200';
        case 'Đã chuẩn bị': return 'bg-orange-100 text-orange-800 border-orange-200';
        case 'Chờ lấy': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'Đã lấy': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'Đã lấy một phần': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
        case 'Đã trả': return 'bg-green-100 text-green-800 border-green-200';
        case 'Trả trễ': return 'bg-red-200 text-red-900 border-red-300';
        case 'Thiếu chờ trả bù': return 'bg-purple-100 text-purple-800 border-purple-200';
        case 'Đã trả (Thiếu-Đền)': return 'bg-red-100 text-red-800 border-red-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
};

interface CostumeStatusDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    status: string;
    items: (SelectedItemCostume & { roleLabel: string, usageContext: string, source: string })[];
    contract: Contract;
    dayKey: 'engagementDay' | 'weddingDay';
    inventoryItems: InventoryItem[];
}

const CostumeStatusDetailModal: React.FC<CostumeStatusDetailModalProps> = ({ isOpen, onClose, status, items, contract, dayKey, inventoryItems }) => {
    
    // Group logic to condense identical items
    const groupedItems = useMemo(() => {
        const groups: Record<string, StatusGroupedItem> = {};
        
        items.forEach(item => {
            const key = item.inventoryItemId; // Group by Inventory ID
            
            if (!groups[key]) {
                const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
                groups[key] = {
                    id: key,
                    name: item.name,
                    code: key,
                    totalQty: 0,
                    sizeCounts: {},
                    roles: new Set(),
                    locations: new Set(),
                    notes: new Set(),
                    deferredInfo: [],
                    compensationInfo: []
                };
            }
            
            const group = groups[key];
            group.totalQty += item.quantity;
            
            const size = item.size || 'N/A';
            group.sizeCounts[size] = (group.sizeCounts[size] || 0) + item.quantity;
            
            group.roles.add(item.roleLabel);
            
            // Find location from inventory variant
            const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
            const variant = invItem?.variants.find(v => v.id === item.variantId);
            if (variant?.location) group.locations.add(variant.location);

            // Collect Return Log info if exists
            if (item.returnLog && item.returnLog.length > 0) {
                 const lastLog = item.returnLog[item.returnLog.length - 1];
                 if (lastLog.notes) group.notes.add(lastLog.notes);
                 
                 if (lastLog.condition === 'thieu' && lastLog.action === 'return-later') {
                     group.deferredInfo?.push({
                         date: lastLog.newReturnDate || 'Chưa hẹn',
                         deposit: lastLog.depositAmount || 0
                     });
                 }
                 if ((lastLog.condition === 'hu-hong' || lastLog.condition === 'mat' || (lastLog.condition === 'thieu' && lastLog.action === 'compensate')) && lastLog.compensationAmount) {
                     group.compensationInfo?.push({
                         amount: lastLog.compensationAmount,
                         reason: lastLog.condition === 'mat' ? 'Mất' : 'Hư hỏng'
                     });
                 }
            }
        });
        
        return Object.values(groups);
    }, [items, inventoryItems]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[90] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className={`p-4 border-b border-app flex justify-between items-center rounded-t-lg ${getStatusColor(status)} bg-opacity-20`}>
                    <div>
                        <h3 className="text-lg font-bold flex items-center gap-2">
                            Chi tiết trạng thái: <span className={`px-2 py-0.5 rounded-md text-sm border bg-white/50 border-black/10`}>{status}</span>
                        </h3>
                        <p className="text-sm opacity-90 mt-1">Hợp đồng: {contract.id} ({dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới'})</p>
                    </div>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6" /></button>
                </div>
                
                <div className="p-6 overflow-y-auto">
                    {groupedItems.length > 0 ? (
                        <div className="space-y-4">
                            {groupedItems.map((group) => (
                                <div key={group.id} className="p-4 bg-app-bg rounded-lg border border-app shadow-sm">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-bold text-app-primary text-base">{group.name}</h4>
                                            <p className="text-xs font-mono text-app-secondary">{group.code}</p>
                                        </div>
                                        <div className="text-right">
                                             <span className="text-lg font-bold text-app-primary">{group.totalQty}</span>
                                             <span className="text-xs text-app-secondary block">Tổng SL</span>
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 text-sm mt-3 pt-3 border-t border-app/50">
                                        <div>
                                            <p className="text-xs font-semibold text-app-secondary uppercase mb-1">Chi tiết Size</p>
                                            <div className="flex flex-wrap gap-2">
                                                {Object.entries(group.sizeCounts).map(([size, count]) => (
                                                    <span key={size} className="px-2 py-0.5 bg-white dark:bg-gray-800 rounded border border-app text-xs font-medium">
                                                        {count} x {size}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-app-secondary uppercase mb-1">Phân loại</p>
                                            <div className="flex flex-wrap gap-1">
                                                {Array.from(group.roles).map(role => (
                                                    <span key={role} className="text-xs text-app-primary bg-app-card px-1.5 py-0.5 rounded border border-app">
                                                        {role}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Location Info (if relevant) */}
                                    {group.locations.size > 0 && (
                                         <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                                            <ArchiveBoxIcon className="h-4 w-4" />
                                            <span>Vị trí kho: <strong>{Array.from(group.locations).join(', ')}</strong></span>
                                        </div>
                                    )}

                                    {/* Warnings / Notes for Issues */}
                                    {(status.includes('Thiếu') || status.includes('Hỏng') || status.includes('Mất') || status.includes('Bẩn')) && (
                                        <div className="mt-3 p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800 text-xs">
                                             <div className="flex items-start gap-2 text-red-700 dark:text-red-300">
                                                 <ExclamationTriangleIcon className="h-4 w-4 shrink-0 mt-0.5" />
                                                 <div>
                                                     {Array.from(group.notes).map((note, idx) => (
                                                         <p key={idx} className="mb-0.5 last:mb-0">- {note}</p>
                                                     ))}
                                                     {group.deferredInfo && group.deferredInfo.map((info, idx) => (
                                                         <p key={`def-${idx}`} className="font-semibold mt-1">
                                                             Hẹn trả: {new Date(info.date).toLocaleDateString('vi-VN')} 
                                                             {info.deposit > 0 && ` (Cọc: ${info.deposit.toLocaleString()}đ)`}
                                                         </p>
                                                     ))}
                                                      {group.compensationInfo && group.compensationInfo.map((info, idx) => (
                                                         <p key={`comp-${idx}`} className="font-semibold mt-1">
                                                             Đã thu: {info.amount.toLocaleString()}đ ({info.reason})
                                                         </p>
                                                     ))}
                                                 </div>
                                             </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-app-secondary italic py-8">Không có sản phẩm nào trong trạng thái này.</p>
                    )}
                </div>
                
                <div className="p-4 border-t border-app flex justify-end bg-app-bg/50 rounded-b-lg">
                    <button onClick={onClose} className="px-6 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-md text-sm font-medium text-app-primary">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CostumeStatusDetailModal;