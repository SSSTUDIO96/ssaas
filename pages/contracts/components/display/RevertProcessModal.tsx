
import React, { useState, useMemo } from 'react';
import { SelectedItemCostume } from '../../../../types';
import { XMarkIcon, ArrowPathIcon } from '../shared/Icons';

export interface ItemToRevert {
    uniqueId: string;
    inventoryItemId: string;
    variantId: string;
    name: string;
    size?: string;
    currentStatus: string;
    targetStatus: string;
    groupKey?: string;
}

interface RevertProcessModalProps {
    isOpen: boolean;
    onClose: () => void;
    items: (SelectedItemCostume & { status: string; source?: string })[];
    onConfirm: (items: ItemToRevert[]) => void;
}

const RevertProcessModal: React.FC<RevertProcessModalProps> = ({ isOpen, onClose, items, onConfirm }) => {
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    const reversibleItems = useMemo(() => {
        const candidates: ItemToRevert[] = [];
        items.forEach(item => {
            const uniqueId = `${item.inventoryItemId}-${item.variantId}`;
            
            // Logic xác định trạng thái đích khi hoàn tác
            if (item.status.startsWith('Đã trả') || item.status.includes('Thiếu')) {
                // Từ Đã trả/Thiếu -> Quay về Đã lấy
                candidates.push({
                    uniqueId,
                    inventoryItemId: item.inventoryItemId,
                    variantId: item.variantId,
                    name: item.name,
                    size: item.size,
                    currentStatus: item.status,
                    targetStatus: 'Đã lấy',
                    groupKey: item.source
                });
            } else if (item.status === 'Đã lấy' || item.status === 'Đã lấy một phần') {
                // Từ Đã lấy -> Quay về Đã chuẩn bị
                candidates.push({
                    uniqueId,
                    inventoryItemId: item.inventoryItemId,
                    variantId: item.variantId,
                    name: item.name,
                    size: item.size,
                    currentStatus: 'Đã lấy',
                    targetStatus: 'Đã chuẩn bị',
                    groupKey: item.source
                });
            } else if (item.status === 'Đã chuẩn bị') {
                 // Từ Đã chuẩn bị -> Quay về Chưa chuẩn bị
                 candidates.push({
                    uniqueId,
                    inventoryItemId: item.inventoryItemId,
                    variantId: item.variantId,
                    name: item.name,
                    size: item.size,
                    currentStatus: 'Đã chuẩn bị',
                    targetStatus: 'Chưa chuẩn bị',
                    groupKey: item.source
                });
            }
        });
        return candidates;
    }, [items]);

    if (!isOpen) return null;

    const toggleItem = (id: string) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedIds(newSet);
    };

    const toggleAll = () => {
        if (selectedIds.size === reversibleItems.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(reversibleItems.map(i => i.uniqueId)));
        }
    };

    const handleConfirm = () => {
        if (selectedIds.size === 0) {
            alert('Vui lòng chọn ít nhất một sản phẩm để hoàn tác.');
            return;
        }
        const itemsToProcess = reversibleItems.filter(i => selectedIds.has(i.uniqueId));
        onConfirm(itemsToProcess);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[90] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center bg-yellow-50 dark:bg-yellow-900/20 rounded-t-lg">
                    <h3 className="text-lg font-bold text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                        <ArrowPathIcon className="h-5 w-5"/>
                        Sửa / Hoàn tác Tiến trình (Đã nhập sai)
                    </h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-app-secondary" /></button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-grow">
                    <div className="bg-blue-50 text-blue-800 p-3 rounded-md text-sm mb-4 border border-blue-200">
                        <strong>Hướng dẫn:</strong> Chọn các sản phẩm bạn muốn quay lại trạng thái trước đó.<br/>
                        Ví dụ: Nếu lỡ bấm "Đã trả" hoặc "Mất", bạn có thể chọn để quay lại trạng thái "Đã lấy" (Đang thuê).
                    </div>

                    {reversibleItems.length > 0 ? (
                        <div className="space-y-2">
                             <div className="flex justify-end mb-2">
                                <button onClick={toggleAll} className="text-xs font-semibold text-blue-600 hover:underline">
                                    {selectedIds.size === reversibleItems.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                </button>
                            </div>
                            <div className="border border-app rounded-md divide-y divide-app max-h-96 overflow-y-auto">
                                {reversibleItems.map((item) => {
                                    const isSelected = selectedIds.has(item.uniqueId);
                                    const isReturned = item.currentStatus.startsWith('Đã trả') || item.currentStatus.includes('Thiếu');
                                    
                                    return (
                                        <div 
                                            key={item.uniqueId} 
                                            className={`flex items-center p-3 hover:bg-app-hover cursor-pointer transition-colors ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                                            onClick={() => toggleItem(item.uniqueId)}
                                        >
                                            <input 
                                                type="checkbox" 
                                                checked={isSelected} 
                                                onChange={() => {}}
                                                className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-4 pointer-events-none"
                                            />
                                            <div className="flex-grow">
                                                <p className="font-bold text-sm text-app-primary">{item.name} <span className="font-normal text-app-secondary text-xs ml-1">(Size: {item.size || 'N/A'})</span></p>
                                                <div className="flex items-center gap-2 text-xs mt-1">
                                                    <span className={`px-2 py-0.5 rounded ${isReturned ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'}`}>{item.currentStatus}</span>
                                                    <span className="text-gray-400 font-bold">&rarr;</span>
                                                    <span className="px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 font-bold border border-yellow-300">{item.targetStatus}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-8 text-app-secondary italic bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
                            Không có sản phẩm nào có thể hoàn tác.
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-app flex justify-end gap-3 bg-app-bg/50 rounded-b-lg">
                    <button onClick={onClose} className="px-4 py-2 rounded-md bg-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600">Hủy</button>
                    <button 
                        onClick={handleConfirm} 
                        disabled={selectedIds.size === 0}
                        className="px-4 py-2 rounded-md bg-yellow-600 text-white text-sm font-medium hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                        Xác nhận Hoàn tác ({selectedIds.size})
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RevertProcessModal;
