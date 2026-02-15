
import React, { useState } from 'react';
import { SelectedItemCostume, InventoryItem } from '../../../../types';
import { XMarkIcon, ArchiveBoxIcon } from '../shared/Icons';

interface PickupModalProps {
    isOpen: boolean;
    onClose: () => void;
    items: SelectedItemCostume[];
    inventoryItems: InventoryItem[];
    onConfirm: (selectedItems: SelectedItemCostume[]) => void;
}

const PickupModal: React.FC<PickupModalProps> = ({ isOpen, onClose, items, inventoryItems, onConfirm }) => {
    const [selectedIndices, setSelectedIndices] = useState<number[]>(items.map((_, i) => i));

    if (!isOpen) return null;

    type GroupedItemType = { id: string, name: string, location: string, items: SelectedItemCostume[], indices: number[] };
    const groupedItems = items.reduce((acc, item, index) => {
        if (!item) return acc;
        const key = item.inventoryItemId;
        if (!acc[key]) {
            const masterItem = inventoryItems.find(i => i.id === key);
            const variant = masterItem?.variants.find(v => v.id === item.variantId);
            
            acc[key] = {
                id: key,
                name: item.name,
                location: variant?.location || 'Chưa xác định',
                items: [],
                indices: []
            };
        }
        acc[key].items.push(item);
        acc[key].indices.push(index);
        return acc;
    }, {} as Record<string, GroupedItemType>);

    const groups = Object.values(groupedItems) as GroupedItemType[];

    const toggleGroup = (groupIndices: number[]) => {
        const allSelected = groupIndices.every(i => selectedIndices.includes(i));
        if (allSelected) {
            setSelectedIndices(prev => prev.filter(i => !groupIndices.includes(i)));
        } else {
            const newSet = new Set([...selectedIndices, ...groupIndices]);
            setSelectedIndices(Array.from(newSet));
        }
    };

    const toggleAll = () => {
        if (selectedIndices.length === items.length) {
            setSelectedIndices([]);
        } else {
            setSelectedIndices(items.map((_, i) => i));
        }
    };

    const handleSubmit = () => {
        if (selectedIndices.length === 0) {
            alert('Vui lòng chọn ít nhất một món đồ để bàn giao.');
            return;
        }
        const selectedItemsList = selectedIndices.map(i => items[i]).filter(Boolean);
        onConfirm(selectedItemsList);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[80] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center">
                    <h3 className="text-lg font-bold text-app-primary">Bàn giao trang phục (Lấy đồ)</h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-app-secondary" /></button>
                </div>
                
                <div className="p-4 overflow-y-auto flex-grow space-y-4">
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-sm font-semibold text-app-primary">Xác nhận các món đồ khách lấy:</label>
                            <button type="button" onClick={toggleAll} className="text-xs text-blue-600 hover:underline font-medium">
                                {selectedIndices.length === items.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                            </button>
                        </div>
                        <div className="border border-app rounded-md max-h-80 overflow-y-auto divide-y divide-app">
                            {groups.map((group) => {
                                const isGroupSelected = group.indices.every(i => selectedIndices.includes(i));
                                const totalQty = group.items.reduce((sum, item) => sum + item.quantity, 0);
                                
                                const sizeCounts: Record<string, number> = {};
                                group.items.forEach(item => {
                                    const s = item.size || 'N/A';
                                    sizeCounts[s] = (sizeCounts[s] || 0) + item.quantity;
                                });
                                const sizeStr = Object.entries(sizeCounts).map(([size, count]) => `${count} Size ${size}`).join(', ');

                                return (
                                    <div key={group.id} className="flex items-start p-3 hover:bg-app-hover transition-colors cursor-pointer" onClick={() => toggleGroup(group.indices)}>
                                        <input 
                                            type="checkbox" 
                                            checked={isGroupSelected} 
                                            onChange={() => {}} 
                                            className="h-5 w-5 mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-3 pointer-events-none"
                                        />
                                        <div className="flex-grow text-sm">
                                            <div className="flex justify-between items-start">
                                                <p className="font-bold text-app-primary">{group.name}</p>
                                                <span className="font-bold text-lg ml-2">{totalQty}</span>
                                            </div>
                                            <p className="text-xs text-app-secondary mt-0.5">
                                                <span className="font-medium text-app-primary">{sizeStr}</span>
                                            </p>
                                            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                                                <ArchiveBoxIcon className="h-3 w-3" />
                                                Tại: {group.location}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-app flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-md bg-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-300">Hủy</button>
                    <button type="button" onClick={handleSubmit} className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">Xác nhận Bàn giao</button>
                </div>
            </div>
        </div>
    );
};

export default PickupModal;
