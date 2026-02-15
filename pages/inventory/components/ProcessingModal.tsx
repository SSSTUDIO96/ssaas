import React, { useState, useEffect } from 'react';
import { InventoryItem, ProcessingItem, ProcessingReason, InventoryItemVariant } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';

interface AvailableItem {
    masterItem: InventoryItem;
    variant: InventoryItemVariant;
}

interface ProcessingModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (item: Omit<ProcessingItem, 'id' | 'startDate'>) => void;
    availableItems: AvailableItem[];
}

const PROCESSING_REASONS: ProcessingReason[] = ['Giặt ủi', 'Sửa chữa', 'Bảo trì khác'];

const ProcessingModal: React.FC<ProcessingModalProps> = ({ isOpen, onClose, onSave, availableItems }) => {
    const [selectedVariantId, setSelectedVariantId] = useState('');
    const [reason, setReason] = useState<ProcessingReason>('Giặt ủi');
    const [expectedReturnDate, setExpectedReturnDate] = useState('');
    const [cost, setCost] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (isOpen && availableItems.length > 0) {
            setSelectedVariantId(availableItems[0].variant.id);
        } else if (isOpen) {
            setSelectedVariantId('');
        }
    }, [availableItems, isOpen]);

    if (!isOpen) return null;

    const resetForm = () => {
        setSelectedVariantId(availableItems.length > 0 ? availableItems[0].variant.id : '');
        setReason('Giặt ủi');
        setExpectedReturnDate('');
        setCost('');
        setNotes('');
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const selectedAvailableItem = availableItems.find(item => item.variant.id === selectedVariantId);
        if (!selectedAvailableItem) {
            alert('Vui lòng chọn một sản phẩm hợp lệ.');
            return;
        }
        onSave({
            inventoryItemId: selectedAvailableItem.masterItem.id,
            variantId: selectedAvailableItem.variant.id,
            reason,
            expectedReturnDate,
            cost: Number(cost) || undefined,
            notes,
        });
        resetForm();
    };

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">Đưa sản phẩm vào xử lý</h3>
                    </div>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                        <div>
                            <label htmlFor="inventoryItemId" className={labelClass}>Chọn sản phẩm (chỉ hiển thị đồ đang sẵn có)</label>
                            <select id="inventoryItemId" value={selectedVariantId} onChange={e => setSelectedVariantId(e.target.value)} className={inputClass} required>
                                {availableItems.map(item => (
                                    <option key={item.variant.id} value={item.variant.id}>
                                        {item.masterItem.name} - Size: {item.variant.size || 'N/A'} ({item.variant.id})
                                    </option>
                                ))}
                            </select>
                            {availableItems.length === 0 && <p className="text-xs text-red-500 mt-1">Không có sản phẩm nào đang sẵn có để gửi đi xử lý.</p>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="reason" className={labelClass}>Lý do</label>
                                <select id="reason" value={reason} onChange={e => setReason(e.target.value as ProcessingReason)} className={inputClass}>
                                    {PROCESSING_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="expectedReturnDate" className={labelClass}>Ngày dự kiến trả</label>
                                <input id="expectedReturnDate" type="date" value={expectedReturnDate} onChange={e => setExpectedReturnDate(e.target.value)} className={inputClass} />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Chi phí xử lý (VND)</label>
                            <CurrencyInput value={cost} onChange={setCost} placeholder="Nếu có" />
                        </div>
                        <div>
                            <label htmlFor="notes" className={labelClass}>Ghi chú</label>
                            <textarea id="notes" value={notes} onChange={e => setNotes(e.target.value)} rows={3} className={inputClass} placeholder="VD: Sửa khóa kéo, giặt khô..."></textarea>
                        </div>
                    </div>
                    <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                        <button type="submit" className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ProcessingModal;