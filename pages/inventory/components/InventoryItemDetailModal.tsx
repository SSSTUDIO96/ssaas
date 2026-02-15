
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { InventoryItem, UsageRecord, EditHistoryRecord, InventoryItemVariant } from '../../../types';
import EditableField from '../../../components/EditableField';
import { COSTUME_GROUPS, ACCESSORY_ITEMS } from '../../../constants';
import { CameraIcon } from '../../contracts/components/shared/Icons';
import { getContractSuffix } from '../../../utils/textUtils';
import { uploadImage } from '../../../services/uploadService';

interface InventoryItemDetailModalProps {
    item: InventoryItem | null;
    onClose: () => void;
    onSave: (item: InventoryItem) => void;
    readOnly?: boolean; // New prop
}

interface GroupedUsageRecord {
    contractId: string;
    customerName: string;
    purpose: string;
    startDate: string;
    endDate: string;
    variantIds: string[];
}

const getPurposeBadge = (purpose: string) => {
    let colorClass = 'bg-gray-100 text-gray-800';
    if (purpose.includes('Studio')) colorClass = 'bg-blue-100 text-blue-800';
    else if (purpose.includes('Ăn hỏi')) colorClass = 'bg-pink-100 text-pink-800';
    else if (purpose.includes('Cưới')) colorClass = 'bg-red-100 text-red-800';
    else if (purpose.includes('Chụp mẫu')) colorClass = 'bg-purple-100 text-purple-800';
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${colorClass}`}>{purpose}</span>;
};

const UsageTable: React.FC<{ records: GroupedUsageRecord[], variants: InventoryItemVariant[] }> = ({ records, variants }) => {
    if (records.length === 0) return <p className="text-sm text-app-secondary text-center py-4">Không có dữ liệu.</p>;
    return (
        <table className="w-full text-sm text-left text-app-secondary">
            <thead className="text-xs uppercase bg-app-bg/50">
                <tr>
                    <th className="px-4 py-2">Khách hàng</th>
                    <th className="px-4 py-2">Mục đích</th>
                    <th className="px-4 py-2">Từ Ngày</th>
                    <th className="px-4 py-2">Đến Ngày</th>
                    <th className="px-4 py-2">Chi tiết Size</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-app">
                {records.map((record, index) => {
                    const variantDetails = record.variantIds.reduce((acc, variantId) => {
                        const variant = variants.find(v => v.id === variantId);
                        const sizeKey = variant?.size || 'N/A';
                        acc[sizeKey] = (acc[sizeKey] || 0) + 1;
                        return acc;
                    }, {} as Record<string, number>);
                    const detailString = Object.entries(variantDetails).map(([size, qty]) => `Size ${size}: ${qty}`).join(', ');
                    return (
                        <tr key={index}>
                            <td className="px-4 py-2">
                                <div className="font-bold text-app-primary">{record.customerName}</div>
                                <div className="text-xs text-gray-500 font-mono mt-0.5">{getContractSuffix(record.contractId)}</div>
                            </td>
                            <td className="px-4 py-2">{getPurposeBadge(record.purpose)}</td>
                            <td className="px-4 py-2">{new Date(record.startDate).toLocaleDateString('vi-VN')}</td>
                            <td className="px-4 py-2">{new Date(record.endDate).toLocaleDateString('vi-VN')}</td>
                            <td className="px-4 py-2">{detailString}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

const HistoryTable: React.FC<{ records: EditHistoryRecord[] }> = ({ records }) => {
    if (records.length === 0) return <p className="text-sm text-app-secondary text-center py-4">Chưa có lịch sử chỉnh sửa.</p>;
    return (
        <table className="w-full text-sm text-left text-app-secondary">
            <thead className="text-xs uppercase bg-app-bg/50">
                <tr>
                    <th className="px-4 py-2">Thời gian</th>
                    <th className="px-4 py-2">Người sửa</th>
                    <th className="px-4 py-2">Trường thay đổi</th>
                    <th className="px-4 py-2">Giá trị cũ</th>
                    <th className="px-4 py-2">Giá trị mới</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-app">
                {records.map((record, index) => (
                    <tr key={index}>
                        <td className="px-4 py-2">{new Date(record.date).toLocaleString('vi-VN')}</td>
                        <td className="px-4 py-2">{record.user}</td>
                        <td className="px-4 py-2 font-medium text-app-primary">{record.field}</td>
                        <td className="px-4 py-2 font-mono text-red-500">{record.oldValue}</td>
                        <td className="px-4 py-2 font-mono text-green-500">{record.newValue}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};

const InventoryItemDetailModal: React.FC<InventoryItemDetailModalProps> = ({ item, onClose, onSave, readOnly = false }) => {
    const [activeTab, setActiveTab] = useState<'variants' | 'history' | 'usage'>('variants');
    const [editedItem, setEditedItem] = useState<InventoryItem | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (item) setEditedItem(JSON.parse(JSON.stringify(item)));
    }, [item]);

    const groupUsageRecords = (records: UsageRecord[]): GroupedUsageRecord[] => {
        if (!records) return [];
        const groups: Record<string, GroupedUsageRecord> = {};
        records.forEach(record => {
            const key = `${record.contractId}|${record.startDate}|${record.endDate}|${record.purpose}`;
            if (!groups[key]) groups[key] = { contractId: record.contractId, customerName: record.customerName, purpose: record.purpose, startDate: record.startDate, endDate: record.endDate, variantIds: [] };
            groups[key].variantIds.push(record.variantId);
        });
        return Object.values(groups);
    };

    // SAFE ACCESS HERE
    const groupedFutureUsage = useMemo(() => groupUsageRecords(editedItem?.usageHistory?.future || []).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()), [editedItem]);
    const groupedPastUsage = useMemo(() => groupUsageRecords(editedItem?.usageHistory?.past || []).sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()), [editedItem]);
    const subCategoryOptions = useMemo(() => { if (!editedItem) return []; if (editedItem.category === 'Trang phục') return Object.keys(COSTUME_GROUPS); if (editedItem.category === 'Phụ kiện') return ACCESSORY_ITEMS; return []; }, [editedItem]);
    const itemTypeOptions = useMemo(() => { if (!editedItem || !editedItem.subCategory) return []; if (editedItem.category === 'Trang phục' && COSTUME_GROUPS[editedItem.subCategory]) return COSTUME_GROUPS[editedItem.subCategory]; return []; }, [editedItem]);

    if (!editedItem) return null;

    const handleFieldChange = (field: keyof InventoryItem, value: string | number) => {
        if (readOnly) return;
        setEditedItem(prev => { if (!prev) return null; const newState = { ...prev, [field]: value }; if (field === 'subCategory') newState.itemType = ''; return newState; });
    };
    const handleDetailChange = (field: keyof InventoryItem['details'], value: string) => {
        if (readOnly) return;
        setEditedItem(prev => prev ? { ...prev, details: { ...prev.details, [field]: value } } : null);
    };
    const handleVariantChange = (variantId: string, field: keyof InventoryItemVariant, value: string | number) => {
        if (readOnly) return;
        setEditedItem(prev => { if (!prev) return null; return { ...prev, variants: prev.variants.map(v => v.id === variantId ? { ...v, [field]: value } : v) }; });
    };

    const handleImageUpdate = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (readOnly) return;
        if (e.target.files && e.target.files[0]) {
            try {
                const url = await uploadImage(e.target.files[0], 'inventory');
                handleFieldChange('imageUrl', url);
            } catch (error) {
                console.error('Image upload failed:', error);
                alert('Lỗi khi tải ảnh. Vui lòng thử lại.');
            }
        }
    };

    const handleSaveChanges = () => { if (editedItem) onSave(editedItem); };
    const totalPastUsage = groupedPastUsage.length;
    const totalFutureUsage = groupedFutureUsage.length;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-5xl m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center">
                    <div><h3 className="text-xl font-bold text-app-primary">Chi tiết sản phẩm: {editedItem.name} ({editedItem.id})</h3><p className="text-xs text-app-secondary">Đã sử dụng: <span className="font-semibold">{totalPastUsage} lượt</span> | Lịch sắp tới: <span className="font-semibold">{totalFutureUsage} lượt</span></p></div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">&times;</button>
                </div>
                <div className="flex-grow p-6 space-y-4 overflow-y-auto max-h-[70vh]">
                    <div className="flex flex-col md:flex-row gap-6">
                        {/* Image Section with Edit Overlay */}
                        <div className="w-full md:w-1/4 flex flex-col items-center">
                            <div className="relative group w-48 h-48 rounded-lg overflow-hidden border border-app shadow-sm bg-gray-100">
                                <img
                                    src={editedItem.imageUrl || 'https://via.placeholder.com/300?text=No+Image'}
                                    alt={editedItem.name}
                                    className="w-full h-full object-cover"
                                />
                                {!readOnly && (
                                    <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                                        <CameraIcon className="w-8 h-8 text-white mb-1" />
                                        <span className="text-white text-xs font-bold uppercase tracking-wider">Đổi ảnh SP</span>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleImageUpdate}
                                            accept="image/*"
                                            className="hidden"
                                        />
                                    </label>
                                )}
                            </div>
                            {!readOnly && (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="mt-2 text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                                >
                                    <CameraIcon className="w-3 h-3" /> Tải ảnh mới
                                </button>
                            )}
                        </div>

                        {/* Fields Section */}
                        <div className="w-full md:w-3/4 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <EditableField label="Tên sản phẩm" initialValue={editedItem.name} onSave={val => handleFieldChange('name', val)} disabled={readOnly} />
                            </div>
                            {subCategoryOptions.length > 0 && <EditableField label="Nhóm sản phẩm" type="select" options={subCategoryOptions} initialValue={editedItem.subCategory || ''} onSave={val => handleFieldChange('subCategory', val)} disabled={readOnly} />}
                            {itemTypeOptions.length > 0 && <EditableField label="Loại chi tiết" type="select" options={itemTypeOptions} initialValue={editedItem.itemType || ''} onSave={val => handleFieldChange('itemType', val)} disabled={readOnly} />}
                            <EditableField label="Giá thuê" initialValue={String(editedItem.rentalPrice)} onSave={val => handleFieldChange('rentalPrice', Number(val))} disabled={readOnly} />
                            <EditableField label="Màu sắc" initialValue={editedItem.details.color || ''} onSave={val => handleDetailChange('color', val)} disabled={readOnly} />
                            <EditableField label="Phong cách" initialValue={editedItem.details.style || ''} onSave={val => handleDetailChange('style', val)} disabled={readOnly} />
                            <div className="md:col-span-2">
                                <EditableField label="Chất liệu" initialValue={editedItem.details.material || ''} onSave={val => handleDetailChange('material', val)} disabled={readOnly} />
                            </div>
                            <div className="md:col-span-2"><EditableField label="Mô tả thiết kế" initialValue={editedItem.details.design || ''} onSave={val => handleDetailChange('design', val)} disabled={readOnly} /></div>
                            <div className="md:col-span-2">
                                <EditableField
                                    label="Link Media (Bộ sưu tập/Video Tiktok)"
                                    initialValue={editedItem.details.mediaUrl || ''}
                                    onSave={val => handleDetailChange('mediaUrl', val)}
                                    disabled={readOnly}
                                    placeholder="https://..."
                                />
                            </div>
                        </div>
                    </div>

                    <div className="border-b border-app mt-4"><nav className="-mb-px flex space-x-6" aria-label="Tabs">{['variants', 'usage', 'history'].map(tab => (<button key={tab} onClick={() => setActiveTab(tab as any)} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === tab ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)]' : 'border-transparent text-app-secondary hover:text-app-primary'}`}>{tab === 'variants' ? 'Các phiên bản (Size)' : tab === 'history' ? 'Lịch sử chỉnh sửa' : 'Lịch sử sử dụng'}</button>))}</nav></div>
                    <div className="mt-4">
                        {activeTab === 'variants' && (
                            <table className="w-full text-sm text-left"><thead className="text-xs uppercase bg-app-bg/50"><tr><th className="px-2 py-2">Size</th><th className="px-2 py-2">Số lượng</th><th className="px-2 py-2">Vị trí</th><th className="px-2 py-2">Trạng thái</th><th className="px-2 py-2 text-center">Hành động</th></tr></thead><tbody>{editedItem.variants.map(variant => (<tr key={variant.id}><td className="px-1 py-1"><EditableField label="" initialValue={variant.size || ''} onSave={val => handleVariantChange(variant.id, 'size', val)} disabled={readOnly} /></td><td className="px-1 py-1"><EditableField label="" initialValue={String(variant.quantity)} onSave={val => handleVariantChange(variant.id, 'quantity', Number(val))} disabled={readOnly} /></td><td className="px-1 py-1"><EditableField label="" initialValue={variant.location} onSave={val => handleVariantChange(variant.id, 'location', val)} disabled={readOnly} /></td><td className="px-1 py-1"><EditableField label="" type="select" initialValue={variant.status} options={['Sẵn sàng', 'Đang thuê', 'Bảo trì', 'Loại bỏ']} onSave={val => handleVariantChange(variant.id, 'status', val)} disabled={readOnly} /></td><td className="px-2 py-2 text-center">{!readOnly ? <button onClick={() => handleVariantChange(variant.id, 'status', variant.status === 'Loại bỏ' ? 'Sẵn sàng' : 'Loại bỏ')} className={`text-xs font-semibold ${variant.status === 'Loại bỏ' ? 'text-green-600' : 'text-red-600'}`}>{variant.status === 'Loại bỏ' ? 'Khôi phục' : 'Loại bỏ'}</button> : <span className="text-xs text-gray-400">--</span>}</td></tr>))}</tbody></table>
                        )}
                        {activeTab === 'history' && <HistoryTable records={editedItem.editHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())} />}
                        {activeTab === 'usage' && (<div className="space-y-4"><div><h4 className="font-semibold text-app-primary mb-2">Lịch sử dụng Sắp tới</h4><UsageTable records={groupedFutureUsage} variants={editedItem.variants} /></div><div><h4 className="font-semibold text-app-primary mb-2">Lịch sử dụng Đã qua</h4><UsageTable records={groupedPastUsage} variants={editedItem.variants} /></div></div>)}
                    </div>
                </div>
                <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3"><button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Đóng</button>{!readOnly && <button type="button" onClick={handleSaveChanges} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu Thay Đổi</button>}</div>
            </div>
        </div>
    );
};

export default InventoryItemDetailModal;
