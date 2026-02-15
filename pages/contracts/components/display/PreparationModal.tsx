
import React, { useState } from 'react';
import { SelectedItemCostume, InventoryItem } from '../../../../types';
import { XMarkIcon, ArchiveBoxIcon } from '../shared/Icons';

interface PreparationModalProps {
    isOpen: boolean;
    onClose: () => void;
    items: SelectedItemCostume[];
    inventoryItems: InventoryItem[];
    onConfirm: (selectedItems: SelectedItemCostume[], newLocation: string, note: string) => void;
}

const PreparationModal: React.FC<PreparationModalProps> = ({ isOpen, onClose, items, inventoryItems, onConfirm }) => {
    // Default to selecting all items
    const [selectedIndices, setSelectedIndices] = useState<number[]>(items.map((_, i) => i));
    const [newLocation, setNewLocation] = useState('');
    const [note, setNote] = useState('');

    if (!isOpen) return null;

    // Group items by InventoryID AND Size
    type GroupedItemType = { id: string, name: string, size: string, location: string, items: SelectedItemCostume[], indices: number[] };

    const groupedItems = items.reduce((acc, item, index) => {
        if (!item) return acc;

        const size = item.size || 'N/A';
        const key = `${item.inventoryItemId}-${size}`;

        if (!acc[key]) {
            const masterItem = inventoryItems.find(i => i.id === item.inventoryItemId);
            const variant = masterItem?.variants.find(v => v.id === item.variantId);

            acc[key] = {
                id: key,
                name: item.name,
                size: size,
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newLocation.trim()) {
            alert('Vui lòng nhập vị trí cất đồ mới (ví dụ: Tủ chờ lấy).');
            return;
        }
        if (selectedIndices.length === 0) {
            alert('Vui lòng chọn ít nhất một món đồ để chuẩn bị.');
            return;
        }
        // Map selected indices back to the original items array
        const selectedItemsList = selectedIndices.map(i => items[i]).filter(Boolean);
        onConfirm(selectedItemsList, newLocation, note);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[80] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center bg-red-50 dark:bg-red-900/20 rounded-t-lg">
                    <h3 className="text-lg font-bold text-red-800 dark:text-red-200 flex items-center gap-2">
                        <ArchiveBoxIcon className="h-5 w-5" />
                        Chuẩn bị trang phục (Xuất kho -{'>'} Chờ bàn giao)
                    </h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-app-secondary" /></button>
                </div>

                <div className="p-4 overflow-y-auto flex-grow space-y-4">
                    <div className="bg-blue-50 p-3 rounded-md border border-blue-200 text-sm text-blue-800 mb-2">
                        ℹ️ <strong>Lưu ý:</strong> Khi bạn nhấn Xác nhận, hệ thống sẽ tự động ghi nhớ vị trí hiện tại (ví dụ: C1, C6) làm "Vị trí gốc". Khi khách trả đồ, hệ thống sẽ gợi ý cất lại đúng vị trí này.
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-sm font-semibold text-app-primary">Chọn trang phục chuyển vị trí:</label>
                            <button type="button" onClick={toggleAll} className="text-xs text-blue-600 hover:underline font-medium">
                                {selectedIndices.length === items.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                            </button>
                        </div>
                        <div className="border border-app rounded-md max-h-60 overflow-y-auto divide-y divide-app">
                            {groups.map((group) => {
                                const isGroupSelected = group.indices.every(i => selectedIndices.includes(i));
                                const totalQty = group.items.reduce((sum, item) => sum + item.quantity, 0);

                                return (
                                    <div key={group.id} className="flex items-start p-3 hover:bg-app-hover transition-colors cursor-pointer" onClick={() => toggleGroup(group.indices)}>
                                        <input
                                            type="checkbox"
                                            checked={isGroupSelected}
                                            onChange={() => { }}
                                            className="h-5 w-5 mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-3 pointer-events-none"
                                        />
                                        <div className="flex-grow text-sm">
                                            <div className="flex justify-between items-start">
                                                <p className="font-bold text-app-primary">{group.name}</p>
                                                <span className="font-bold text-lg ml-2">{totalQty}</span>
                                            </div>
                                            <p className="text-xs text-app-secondary mt-0.5">
                                                <span className="font-medium text-app-primary">Size: {group.size}</span>
                                            </p>
                                            <p className="text-xs text-green-600 font-bold mt-1 flex items-center gap-1">
                                                <ArchiveBoxIcon className="h-3 w-3" />
                                                Vị trí hiện tại: {group.location}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-app-primary mb-1">Vị trí mới (Kho/Tủ chờ lấy) <span className="text-red-500">*</span></label>
                            <input
                                type="text"
                                value={newLocation}
                                onChange={e => setNewLocation(e.target.value)}
                                className="block w-full rounded-md border-2 border-app bg-white p-2.5 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                placeholder="VD: A03, Kệ chờ A1, Tủ lễ tân..."
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-app-secondary mb-1">Ghi chú chuẩn bị</label>
                            <textarea
                                value={note}
                                onChange={e => setNote(e.target.value)}
                                rows={2}
                                className="block w-full rounded-md border-app bg-app-bg p-2 text-sm"
                                placeholder="VD: Đã là ủi xong, treo cùng túi vest..."
                            />
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-app flex justify-end gap-3 bg-app-bg/50 rounded-b-lg">
                    <button type="button" onClick={onClose} className="px-4 py-2 rounded-md bg-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-300">Hủy</button>
                    <button type="button" onClick={handleSubmit} className="px-4 py-2 rounded-md bg-green-600 text-white text-sm font-medium hover:bg-green-700 shadow-md">Xác nhận & Chuyển kho</button>
                </div>
            </div>
        </div>
    );
};

export default PreparationModal;
