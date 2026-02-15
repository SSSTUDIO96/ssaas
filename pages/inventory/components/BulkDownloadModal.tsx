
import React, { useState, useMemo } from 'react';
import { InventoryItem } from '../../../types';
import { XMarkIcon, ArrowDownTrayIcon } from '../../contracts/components/shared/Icons';

interface BulkDownloadModalProps {
    isOpen: boolean;
    onClose: () => void;
    inventoryItems: InventoryItem[];
    onConfirm: (items: InventoryItem[], categoryName: string) => void; // Updated signature
    isProcessing: boolean;
}

const BulkDownloadModal: React.FC<BulkDownloadModalProps> = ({ isOpen, onClose, inventoryItems, onConfirm, isProcessing }) => {
    const [selectedSubCategory, setSelectedSubCategory] = useState<string>('');
    const [selectedItemType, setSelectedItemType] = useState<string>('');
    const [selectedStatus, setSelectedStatus] = useState<string>('');

    // 1. Get Unique SubCategories (e.g. Váy, Vest, Áo dài)
    const subCategories = useMemo(() => {
        const subs = new Set<string>();
        inventoryItems.forEach(item => {
            if (item.subCategory) subs.add(item.subCategory);
        });
        return Array.from(subs).sort();
    }, [inventoryItems]);

    // 2. Get Item Types based on selected SubCategory
    const itemTypes = useMemo(() => {
        if (!selectedSubCategory) return [];
        const types = new Set<string>();
        inventoryItems.forEach(item => {
            if (item.subCategory === selectedSubCategory && item.itemType) {
                types.add(item.itemType);
            }
        });
        return Array.from(types).sort();
    }, [inventoryItems, selectedSubCategory]);

    // 3. Filter Logic
    const filteredItems = useMemo(() => {
        return inventoryItems.filter(item => {
            // Filter by Sub Category
            if (selectedSubCategory && item.subCategory !== selectedSubCategory) return false;
            
            // Filter by Item Type
            if (selectedItemType && item.itemType !== selectedItemType) return false;

            // Filter by Status (Check if ANY variant matches the status)
            if (selectedStatus) {
                const hasStatus = item.variants.some(v => v.status === selectedStatus);
                if (!hasStatus) return false;
            }

            return true;
        });
    }, [inventoryItems, selectedSubCategory, selectedItemType, selectedStatus]);

    const handleConfirm = () => {
        // Pass the specific sub-category name if selected, otherwise pass a generic name or Item Type if needed
        let nameForFile = '';
        if (selectedSubCategory) {
            nameForFile = selectedSubCategory;
            if (selectedItemType) {
                nameForFile += `_${selectedItemType}`;
            }
        }
        
        onConfirm(filteredItems, nameForFile);
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-app bg-white dark:bg-gray-700 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm p-2.5 text-app-primary border border-gray-300 dark:border-gray-600";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[100] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md animate-fade-in-up" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-app-primary flex items-center gap-2">
                        <ArrowDownTrayIcon className="h-5 w-5 text-blue-600" />
                        Tải ảnh hàng loạt
                    </h3>
                    <button onClick={onClose} disabled={isProcessing} className="text-gray-400 hover:text-gray-600">
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    <p className="text-sm text-gray-500 italic mb-4">
                        Chọn các tiêu chí bên dưới để lọc ra danh sách ảnh cần tải về (đóng dấu mã số).
                    </p>

                    <div>
                        <label className={labelClass}>Nhóm sản phẩm (Sub-Category)</label>
                        <select 
                            value={selectedSubCategory} 
                            onChange={e => { setSelectedSubCategory(e.target.value); setSelectedItemType(''); }} 
                            className={inputClass}
                        >
                            <option value="">-- Tất cả --</option>
                            {subCategories.map(sub => (
                                <option key={sub} value={sub}>{sub}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className={labelClass}>Chi tiết loại (Item Type)</label>
                        <select 
                            value={selectedItemType} 
                            onChange={e => setSelectedItemType(e.target.value)} 
                            className={inputClass}
                            disabled={!selectedSubCategory}
                        >
                            <option value="">-- Tất cả --</option>
                            {itemTypes.map(type => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className={labelClass}>Trạng thái kho hiện tại</label>
                        <select 
                            value={selectedStatus} 
                            onChange={e => setSelectedStatus(e.target.value)} 
                            className={inputClass}
                        >
                            <option value="">-- Tất cả --</option>
                            <option value="Sẵn sàng">Sẵn sàng</option>
                            <option value="Đang thuê">Đang thuê</option>
                            <option value="Chờ lấy">Chờ lấy</option>
                            <option value="Bảo trì">Bảo trì</option>
                            <option value="Loại bỏ">Loại bỏ / Thanh lý</option>
                        </select>
                    </div>

                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md border border-blue-100 dark:border-blue-800 text-center">
                        <p className="text-xs text-blue-800 dark:text-blue-300 font-medium">
                            Tìm thấy: <span className="text-xl font-bold">{filteredItems.length}</span> sản phẩm
                        </p>
                    </div>
                </div>

                <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex justify-end gap-3 rounded-b-lg">
                    <button 
                        onClick={onClose} 
                        disabled={isProcessing}
                        className="px-4 py-2 rounded-md bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-sm font-medium hover:bg-gray-300"
                    >
                        Hủy
                    </button>
                    <button 
                        onClick={handleConfirm}
                        disabled={filteredItems.length === 0 || isProcessing}
                        className={`px-6 py-2 rounded-md text-white text-sm font-bold shadow-md flex items-center gap-2 transition-all ${filteredItems.length === 0 || isProcessing ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        {isProcessing ? (
                            <>
                                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                Đang xử lý...
                            </>
                        ) : (
                            <>
                                <ArrowDownTrayIcon className="h-4 w-4" />
                                Tải xuống ngay
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BulkDownloadModal;
