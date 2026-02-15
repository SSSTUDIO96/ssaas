
import React, { useState } from 'react';
import { InventoryItem, InventoryItemVariant } from '../../../../types';
import { XMarkIcon, ExclamationTriangleIcon, TrashIcon } from '../../../contracts/components/shared/Icons';

interface DiscardItemModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: InventoryItem;
    variant: InventoryItemVariant;
    onConfirm: (reason: string, note: string) => void;
}

const DiscardItemModal: React.FC<DiscardItemModalProps> = ({ isOpen, onClose, item, variant, onConfirm }) => {
    const [reasonType, setReasonType] = useState<'hỏng' | 'mất' | 'thanh lý'>('hỏng');
    const [note, setNote] = useState('');

    if (!isOpen) return null;

    // Check for future usage
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const upcomingUsages = item.usageHistory.future.filter(u => {
        if (u.variantId !== variant.id) return false;
        const startDate = new Date(u.startDate);
        return startDate >= now;
    });

    const hasConflict = upcomingUsages.length > 0;

    const handleSubmit = () => {
        if (hasConflict && !window.confirm("Sản phẩm này đang có lịch đặt sắp tới. Bạn có chắc chắn muốn loại bỏ không? Việc này sẽ ảnh hưởng đến các hợp đồng chưa thực hiện.")) {
            return;
        }
        
        let reasonText = '';
        switch (reasonType) {
            case 'hỏng': reasonText = 'Hư hỏng không thể sửa chữa'; break;
            case 'mất': reasonText = 'Thất lạc / Mất'; break;
            case 'thanh lý': reasonText = 'Thanh lý / Loại bỏ'; break;
        }

        const finalNote = `${reasonText}${note ? `: ${note}` : ''}`;
        onConfirm(finalNote, note);
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-[200] flex justify-center items-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-red-100 dark:border-red-900 bg-red-50 dark:bg-red-900/20 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                        <TrashIcon className="h-5 w-5" />
                        Báo Mất / Hủy Sản phẩm
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <XMarkIcon className="h-6 w-6" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="flex items-start gap-4">
                        <img 
                            src={item.imageUrl} 
                            alt={item.name} 
                            className="w-20 h-20 object-cover rounded-lg border border-gray-200 shadow-sm"
                        />
                        <div>
                            <p className="font-bold text-gray-800 dark:text-white text-sm">{item.name}</p>
                            <p className="text-xs text-gray-500 font-mono mt-1">Mã: {item.id}</p>
                            <span className="inline-block mt-2 px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-bold rounded">
                                Size: {variant.size || 'FS'}
                            </span>
                        </div>
                    </div>

                    {hasConflict && (
                        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-3">
                            <ExclamationTriangleIcon className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                            <div className="text-sm text-orange-800">
                                <p className="font-bold">Cảnh báo: Có {upcomingUsages.length} lịch đặt sắp tới!</p>
                                <p className="text-xs mt-1">Sản phẩm này đang được giữ cho các hợp đồng tương lai (VD: {upcomingUsages[0].contractId}). Việc loại bỏ sẽ gây thiếu đồ.</p>
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Nguyên nhân loại bỏ</label>
                        <div className="grid grid-cols-3 gap-3">
                            <button 
                                onClick={() => setReasonType('hỏng')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${reasonType === 'hỏng' ? 'bg-red-100 border-red-300 text-red-800 ring-1 ring-red-400' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                Hư hỏng
                            </button>
                            <button 
                                onClick={() => setReasonType('mất')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${reasonType === 'mất' ? 'bg-orange-100 border-orange-300 text-orange-800 ring-1 ring-orange-400' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                Thất lạc
                            </button>
                            <button 
                                onClick={() => setReasonType('thanh lý')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${reasonType === 'thanh lý' ? 'bg-gray-200 border-gray-300 text-gray-800 ring-1 ring-gray-400' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                            >
                                Thanh lý
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Ghi chú chi tiết</label>
                        <textarea 
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                            rows={3}
                            placeholder="VD: Rách lớn không sửa được, Khách làm mất ngày 12/10..."
                        />
                    </div>
                </div>

                <div className="p-4 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                    <button onClick={onClose} className="px-5 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 font-bold text-sm hover:bg-gray-50 transition-colors">
                        Hủy bỏ
                    </button>
                    <button 
                        onClick={handleSubmit}
                        className="px-6 py-2.5 bg-red-600 text-white rounded-lg font-bold text-sm hover:bg-red-700 shadow-lg transition-transform active:scale-95"
                    >
                        Xác nhận Loại bỏ
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DiscardItemModal;
