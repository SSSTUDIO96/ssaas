
import React, { useState, useEffect } from 'react';
import { PurchaseOrder, InventoryItem } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';
import { uploadImage } from '../../../services/uploadService';

interface EditReceivedOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (updatedOrder: PurchaseOrder, updatedInventoryItem: InventoryItem) => void;
    order: PurchaseOrder;
    inventoryItem: InventoryItem;
}

const EditReceivedOrderModal: React.FC<EditReceivedOrderModalProps> = ({ isOpen, onClose, onSave, order, inventoryItem }) => {
    const [localOrder, setLocalOrder] = useState<PurchaseOrder>(order);

    // Note: Inventory Item editing is now decoupled. This modal focuses on the Order financial side.
    // To edit the item details (name, price), users should use the Inventory Management screen.

    useEffect(() => {
        if (isOpen) {
            setLocalOrder(JSON.parse(JSON.stringify(order)));
        }
    }, [order, isOpen]);

    const handleOrderChange = (field: keyof PurchaseOrder, value: any) => {
        setLocalOrder(prev => ({ ...prev, [field]: value }));
    };

    const [imageUploading, setImageUploading] = useState(false);
    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setImageUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'inventory');
                handleOrderChange('packageImageUrl', url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setImageUploading(false);
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Pass original inventoryItem back since we didn't modify it here.
        // We only modify the Order.
        onSave(localOrder, inventoryItem);
        onClose();
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const fieldsetClassName = "border border-app p-4 rounded-md space-y-4";
    const legendClassName = "text-base font-semibold text-app-primary px-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">Chỉnh sửa Đơn hàng đã nhận</h3>
                        <p className="text-sm text-app-secondary">Đơn hàng: {order.id}</p>
                    </div>
                    <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                        <fieldset className={fieldsetClassName}>
                            <legend className={legendClassName}>Thông tin Thanh toán & Nhận hàng</legend>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClass}>Ngày nhận</label>
                                    <input type="date" value={localOrder.receiptDate || ''} onChange={e => handleOrderChange('receiptDate', e.target.value)} className={inputClass} />
                                </div>
                                <div>
                                    <label className={labelClass}>Thanh toán cuối</label>
                                    <CurrencyInput value={String(localOrder.finalPayment || 0)} onChange={val => handleOrderChange('finalPayment', Number(val))} />
                                </div>
                            </div>
                            <div className="flex items-center space-x-6">
                                <div className="shrink-0 text-center">
                                    <img className="h-24 w-24 object-cover rounded-md border border-app" src={localOrder.packageImageUrl || 'https://via.placeholder.com/150'} alt="Package" />
                                    <span className="text-xs text-app-secondary">Ảnh kiện hàng</span>
                                </div>
                                <label className="block w-full">
                                    <span className={labelClass}>Thay đổi ảnh kiện hàng</span>
                                    <input type="file" onChange={handleImageChange} accept="image/*" className="block w-full text-sm text-app-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)] dark:file:bg-gray-600 dark:file:text-gray-200 dark:hover:file:bg-gray-500" />
                                </label>
                            </div>
                        </fieldset>

                        <div className="bg-blue-50 p-4 rounded text-sm text-blue-800 border border-blue-200">
                            <strong>Lưu ý:</strong> Để chỉnh sửa thông tin chi tiết của sản phẩm (Tên, Giá thuê, Vị trí...), vui lòng truy cập mục <strong>Quản lý Kho</strong>.
                            Việc sửa ở đây chỉ cập nhật thông tin tài chính của đơn đặt hàng.
                        </div>
                    </div>
                    <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                        <button type="submit" className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu thay đổi</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditReceivedOrderModal;
