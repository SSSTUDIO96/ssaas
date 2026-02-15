
import React, { useState, useMemo, useEffect } from 'react';
import { ProcessingItem, InventoryItem, ProcessingReason, Page } from '../../../types';
import ProcessingModal from './ProcessingModal';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';
import CurrencyInput from '../../../components/CurrencyInput';

interface ProcessingProps {
  processingItems: ProcessingItem[];
  inventoryItems: InventoryItem[];
  onSendToProcessing: (item: Omit<ProcessingItem, 'id' | 'startDate'>) => void;
  onCompleteProcessing: (processingItemId: string, result: 'success' | 'failure', details?: { newLocation: string; newRentalPrice: number; actualCost: number; failureReason?: string }) => void;
  setActivePage: (page: Page) => void;
}

interface ProcessingCompleteModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: ProcessingItem;
    inventoryItem: InventoryItem;
    onSave: (details: { newLocation: string; newRentalPrice: number; actualCost: number }) => void;
}

const ProcessingCompleteModal: React.FC<ProcessingCompleteModalProps> = ({ isOpen, onClose, item, inventoryItem, onSave }) => {
    const variant = useMemo(() => inventoryItem.variants.find(v => v.id === item.variantId), [inventoryItem, item]);
    
    // SMART SUGGESTION: Priority: Original Location -> Current Location -> Empty
    const initialLocation = variant?.originalLocation || (variant?.location?.includes('Kho Xử Lý') ? '' : variant?.location) || '';
    
    const [newLocation, setNewLocation] = useState(initialLocation);
    const [newRentalPrice, setNewRentalPrice] = useState(String(inventoryItem.rentalPrice));
    const [actualCost, setActualCost] = useState(item.cost ? String(item.cost) : '0');

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ newLocation, newRentalPrice: Number(newRentalPrice), actualCost: Number(actualCost) });
    };

    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">Hoàn tất xử lý: {inventoryItem.name}</h3>
                    </div>
                    <div className="p-6 space-y-4">
                        <div>
                            <label htmlFor="newLocation" className={labelClass}>
                                Vị trí cất đồ mới 
                                {variant?.originalLocation && <span className="text-green-600 font-bold ml-1">(Gợi ý kho: {variant.originalLocation})</span>}
                            </label>
                            <input 
                                id="newLocation" 
                                type="text" 
                                value={newLocation} 
                                onChange={e => setNewLocation(e.target.value)} 
                                className="block w-full text-sm p-2 border rounded-md bg-app-card border-app" 
                                placeholder={variant?.originalLocation || "Nhập vị trí..."}
                                required 
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Chi phí xử lý (Thực tế)</label>
                            <CurrencyInput value={actualCost} onChange={setActualCost} placeholder="0" />
                            <p className="text-xs text-app-secondary mt-1 italic">Chi phí này sẽ được ghi nhận vào mục Tài chính - Quản lý chi phí.</p>
                        </div>
                        <div>
                            <label className={labelClass}>Cập nhật giá thuê (nếu cần)</label>
                            <CurrencyInput value={newRentalPrice} onChange={setNewRentalPrice} />
                        </div>
                    </div>
                    <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm bg-gray-200 hover:bg-gray-300">Hủy</button>
                        <button type="submit" className="px-6 py-2 rounded-lg text-sm text-white bg-green-600 hover:bg-green-700">Lưu & Đưa vào kho</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const UnrepairableDecisionModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    item: ProcessingItem;
    inventoryItem: InventoryItem;
    onMarkAsRemoved: (reason: string) => void;
    onReorder: (reason: string) => void;
}> = ({ isOpen, onClose, item, inventoryItem, onMarkAsRemoved, onReorder }) => {
    // Pre-fill reason with existing notes to preserve contract/compensation info
    const [confirmReason, setConfirmReason] = useState('');

    useEffect(() => {
        if (isOpen && item.notes) {
            setConfirmReason(item.notes);
        }
    }, [isOpen, item]);

    if (!isOpen) return null;
    const variant = inventoryItem.variants.find(v => v.id === item.variantId);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app bg-red-50 dark:bg-red-900/20 rounded-t-lg">
                    <h3 className="text-xl font-bold text-red-600">Xác nhận Loại bỏ Trang phục</h3>
                    <p className="text-sm text-app-secondary">{inventoryItem.name} (Size: {variant?.size || 'N/A'})</p>
                </div>
                <div className="p-6 space-y-4">
                    <p className="text-sm">Sản phẩm này sẽ bị chuyển sang trạng thái <strong>Loại bỏ/Mất</strong>. Vui lòng xác nhận thông tin ghi nhận vào lịch sử:</p>
                    
                    <div>
                        <label className="block text-sm font-medium text-app-secondary mb-1">Thông tin nguyên nhân (sẽ lưu vào lịch sử)</label>
                        <textarea 
                            className="w-full p-2 border border-app rounded-md text-sm bg-app-bg"
                            rows={4}
                            value={confirmReason}
                            onChange={(e) => setConfirmReason(e.target.value)}
                            placeholder="VD: HĐ: [Mã] - Khách làm hỏng không sửa được..."
                        />
                        <p className="text-xs text-gray-500 mt-1 italic">
                            * Lưu ý: Nếu có thông tin "Đã Bồi thường: ..." từ bước trả đồ, vui lòng giữ nguyên để hệ thống ghi nhận doanh thu bồi thường vào báo cáo.
                        </p>
                    </div>
                </div>
                <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm rounded-md bg-gray-200">Hủy</button>
                    <button type="button" onClick={() => onMarkAsRemoved(confirmReason)} className="px-6 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700">Xác nhận Loại bỏ</button>
                    <button type="button" onClick={() => onReorder(confirmReason)} className="px-6 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700">Loại bỏ & Mua lại</button>
                </div>
            </div>
        </div>
    );
};

const Processing: React.FC<ProcessingProps> = ({ processingItems, inventoryItems, onSendToProcessing, onCompleteProcessing, setActivePage }) => {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [lightboxItem, setLightboxItem] = useState<ProcessingItem | null>(null);
    const [completingItem, setCompletingItem] = useState<ProcessingItem | null>(null);
    const [unrepairableModalItem, setUnrepairableModalItem] = useState<ProcessingItem | null>(null);

    const availableItems = inventoryItems.flatMap(item => 
        item.variants
            .filter(variant => variant.status === 'Sẵn sàng')
            .map(variant => ({
                masterItem: item,
                variant: variant
            }))
    );
    
    const handleOpenUnrepairableModal = (item: ProcessingItem) => {
        setUnrepairableModalItem(item);
    };

    const handleMarkAsRemoved = (reason: string) => {
        if (unrepairableModalItem) {
            // Ensure standard prefix is added if not present in the edited text
            const formattedReason = reason.startsWith('LOST_ITEM') ? reason : `LOST_ITEM | ${reason}`; 
            onCompleteProcessing(unrepairableModalItem.id, 'failure', { newLocation: '', newRentalPrice: 0, actualCost: 0, failureReason: formattedReason });
            setUnrepairableModalItem(null);
        }
    };

    const handleReorder = (reason: string) => {
        if (unrepairableModalItem) {
            const formattedReason = reason.startsWith('LOST_ITEM') ? reason : `LOST_ITEM | ${reason}`; 
            onCompleteProcessing(unrepairableModalItem.id, 'failure', { newLocation: '', newRentalPrice: 0, actualCost: 0, failureReason: formattedReason });
            setActivePage('kho-trang-phuc-dat-mua');
            setUnrepairableModalItem(null);
        }
    };
    
    const handleSaveCompletion = (details: { newLocation: string, newRentalPrice: number, actualCost: number }) => {
        if (completingItem) {
            onCompleteProcessing(completingItem.id, 'success', details);
            setCompletingItem(null);
        }
    };

    const groupedItems = useMemo(() => {
        const groups: Record<ProcessingReason, ProcessingItem[]> = {
            'Giặt ủi': [],
            'Sửa chữa': [],
            'Bảo trì khác': [],
        };
        processingItems.forEach(item => {
            if (groups[item.reason]) {
                groups[item.reason].push(item);
            }
        });
        return groups;
    }, [processingItems]);

    const renderItemGroup = (title: string, items: ProcessingItem[]) => (
        <div key={title}>
            <h4 className="text-lg font-semibold text-app-primary mb-2">{title}</h4>
            {items.length > 0 ? (
                <div className="bg-app-card rounded-lg shadow-inner border border-app overflow-x-auto">
                    <table className="w-full text-sm text-left text-app-secondary">
                        <thead className="text-xs uppercase bg-app-bg/50">
                            <tr>
                                <th className="px-6 py-3">Sản phẩm</th>
                                <th className="px-6 py-3">Ngày gửi</th>
                                <th className="px-6 py-3">Thông tin / Ghi chú</th> 
                                <th className="px-6 py-3 text-right">Chi phí dự kiến (VND)</th>
                                <th className="px-6 py-3 text-center">Hành Động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {items.map((item) => {
                                const itemDetail = inventoryItems.find(i => i.id === item.inventoryItemId);
                                const variantDetail = itemDetail?.variants.find(v => v.id === item.variantId);
                                if (!itemDetail || !variantDetail) return null;

                                return (
                                    <tr key={item.id} className="hover:bg-app-hover">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center space-x-3">
                                                <img src={itemDetail.imageUrl} alt={itemDetail.name} className="h-10 w-10 rounded-md object-cover cursor-pointer" onClick={() => setLightboxItem(item)}/>
                                                <div>
                                                    <div className="font-medium text-app-primary">{itemDetail.name}</div>
                                                    <div className="text-xs font-mono">{item.variantId} (Size: {variantDetail.size || 'N/A'})</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">{new Date(item.startDate).toLocaleDateString('vi-VN')}</td>
                                        <td className="px-6 py-4 max-w-xs truncate" title={item.notes}>
                                            {item.notes || '--'}
                                        </td>
                                        <td className="px-6 py-4 text-right font-mono text-red-500">{(item.cost || 0).toLocaleString('vi-VN')}</td>
                                        <td className="px-6 py-4 text-center">
                                            {item.reason === 'Giặt ủi' ? (
                                                <button onClick={() => setCompletingItem(item)} className="font-semibold text-green-600 hover:underline">Hoàn thành</button>
                                            ) : (
                                                <div className="flex justify-center items-center gap-4">
                                                    <button onClick={() => setCompletingItem(item)} className="font-semibold text-green-600 hover:underline">Xử lý được</button>
                                                    <button onClick={() => handleOpenUnrepairableModal(item)} className="font-semibold text-red-500 hover:underline">Không xử lý được</button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-center text-sm text-app-secondary italic p-4 bg-app-card rounded-md border">Không có sản phẩm nào.</p>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            {lightboxItem && (() => {
                const itemDetail = inventoryItems.find(i => i.id === lightboxItem.inventoryItemId);
                if (!itemDetail) return null;
                return (<ImageDetailLightbox isOpen={!!lightboxItem} onClose={() => setLightboxItem(null)} imageUrl={itemDetail.imageUrl} title={itemDetail.name} subtitle={`Đang xử lý: ${lightboxItem.reason}`} details={[{ label: 'Ghi chú', value: lightboxItem.notes || 'Không có' }]}/>);
            })()}
            {completingItem && (() => {
                const inventoryItem = inventoryItems.find(i => i.id === completingItem.inventoryItemId);
                if (!inventoryItem) return null;
                return <ProcessingCompleteModal isOpen={!!completingItem} onClose={() => setCompletingItem(null)} item={completingItem} inventoryItem={inventoryItem} onSave={handleSaveCompletion} />;
            })()}
            {unrepairableModalItem && (() => {
                const inventoryItem = inventoryItems.find(i => i.id === unrepairableModalItem.inventoryItemId);
                if (!inventoryItem) return null;
                return <UnrepairableDecisionModal
                            isOpen={!!unrepairableModalItem}
                            onClose={() => setUnrepairableModalItem(null)}
                            item={unrepairableModalItem}
                            inventoryItem={inventoryItem}
                            onMarkAsRemoved={handleMarkAsRemoved}
                            onReorder={handleReorder}
                        />;
            })()}
            <ProcessingModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSave={(item) => { onSendToProcessing(item); setIsAddModalOpen(false); }} availableItems={availableItems} />
            
            <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-app-primary">Trang Phục Chờ Xử Lý</h3>
                <button onClick={() => setIsAddModalOpen(true)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors">+ Đưa vào xử lý</button>
            </div>
            
            <div className="space-y-8">
                {renderItemGroup('Giặt ủi', groupedItems['Giặt ủi'])}
                {renderItemGroup('Sửa chữa', groupedItems['Sửa chữa'])}
                {renderItemGroup('Bảo trì khác', groupedItems['Bảo trì khác'])}
            </div>
        </div>
    );
};

export default Processing;
