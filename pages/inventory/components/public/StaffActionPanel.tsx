
import React from 'react';
import { Contract, InventoryItemStatus, InventoryItem, InventoryItemVariant } from '../../../../types';
import { getContractSuffix, formatContractDisplayId } from '../../../../utils/textUtils';
import { UserGroupIcon, CameraIcon, CheckBadgeIcon, ArchiveBoxIcon, ArrowPathIcon, TrashIcon, XMarkIcon } from '../../../contracts/components/shared/Icons';
import CurrencyInput from '../../../../components/CurrencyInput';

interface StaffActionPanelProps {
    isAuthenticated: boolean;
    canManageInventory: boolean;
    activeContractUsages: { contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', dayLabel: string, date: Date }[];
    onAction: (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', action: 'prepare' | 'pickup' | 'return') => void;
    isEditing: boolean;
    onToggleEdit: () => void;
    editData: { location: string; status: string; price: string };
    onEditDataChange: (field: string, value: string) => void;
    onSaveEdit: () => void;
    onReportIssue: (type: 'broken' | 'lost') => void;
    onDiscard: () => void;
    onCancelBooking?: (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay') => void;
    onReplaceItem?: (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay') => void;
    currentVariantId?: string;
    isDirector: boolean;
}

const StaffActionPanel: React.FC<StaffActionPanelProps> = ({
    isAuthenticated,
    canManageInventory,
    activeContractUsages,
    onAction,
    isEditing,
    onToggleEdit,
    editData,
    onEditDataChange,
    onSaveEdit,
    onReportIssue,
    onDiscard,
    onCancelBooking,
    onReplaceItem,
    currentVariantId,
    isDirector
}) => {
    if (!isAuthenticated) return null;

    return (
        <div className="mb-8 border border-blue-200 bg-blue-50/50 rounded-xl p-4 shadow-sm animate-fade-in-up">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-blue-800 flex items-center gap-2">
                    <UserGroupIcon className="h-5 w-5" /> Khu vực nhân viên
                </h3>

                {/* Actions Group */}
                {canManageInventory && (
                    <div className="flex gap-2">
                        {/* DISCARD BUTTON */}
                        <button
                            onClick={onDiscard}
                            className="text-xs bg-white border border-red-200 text-red-600 px-3 py-1 rounded hover:bg-red-50 transition-colors flex items-center gap-1 font-bold"
                            title="Báo mất hoặc hủy sản phẩm này (Loại bỏ khỏi kho)"
                        >
                            <TrashIcon className="h-3 w-3" /> Báo Mất / Hủy
                        </button>

                        <button onClick={onToggleEdit} className="text-xs bg-white border border-blue-200 text-blue-600 px-3 py-1 rounded hover:bg-blue-100 transition-colors font-medium">
                            {isEditing ? 'Hủy sửa' : 'Cập nhật kho'}
                        </button>
                    </div>
                )}
            </div>

            {/* 1. CONTRACT ACTIONS */}
            {activeContractUsages.length > 0 ? (
                <div className="space-y-3 mb-4">
                    <p className="text-xs font-bold text-gray-500 uppercase">Hợp đồng đang sử dụng món này:</p>
                    {activeContractUsages.map(usage => {
                        const c = usage.contract;
                        const isEngagement = usage.dayKey === 'engagementDay';
                        const isShoot = usage.dayKey === 'shootDay';

                        let labelColor = 'text-purple-600';
                        if (isShoot) labelColor = 'text-blue-600';
                        if (isEngagement) labelColor = 'text-pink-600';
                        if (usage.dayKey === 'weddingDay') labelColor = 'text-red-600';

                        return (
                            <div key={c.id + usage.dayKey} className="bg-white p-3 rounded border border-gray-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                <div>
                                    <div className="font-bold text-blue-700 flex items-center gap-2">
                                        <a href={`/contracts/${c.id}`} className="hover:underline">{formatContractDisplayId(c, c.id)}</a>
                                        <span className="text-gray-400 font-normal">- {c.customerInfo.name}</span>
                                    </div>
                                    <div className="text-xs text-gray-500 mt-0.5">
                                        {usage.date.toLocaleDateString('vi-VN')} - <span className={`font-bold ${labelColor}`}>{usage.dayLabel}</span>
                                    </div>
                                </div>

                                {/* Action Buttons (Restricted) */}
                                {canManageInventory ? (
                                    <div className="flex gap-2 flex-wrap">
                                        {isShoot ? (
                                            // STUDIO SHOOT BUTTONS (SIMPLIFIED: Prepare -> Return/Finish)
                                            <>
                                                <button onClick={() => onAction(c, usage.dayKey, 'prepare')} className="px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 bg-blue-50 text-blue-600 border border-blue-200 flex items-center gap-1">
                                                    <ArchiveBoxIcon className="h-3 w-3" /> Soạn đồ (Studio)
                                                </button>
                                                {/* No 'Khách lấy' for Studio */}
                                                <button onClick={() => onAction(c, usage.dayKey, 'return')} className="px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 bg-green-50 text-green-600 border border-green-200 flex items-center gap-1">
                                                    <CheckBadgeIcon className="h-3 w-3" /> Thu đồ (Hoàn tất)
                                                </button>
                                            </>
                                        ) : (
                                            // EVENT DAY BUTTONS (Full Process: Prepare -> Pickup -> Return)
                                            <>
                                                <button onClick={() => onAction(c, usage.dayKey, 'prepare')} className={`px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 ${isEngagement ? 'bg-yellow-100 text-yellow-700' : 'bg-yellow-50 text-yellow-600 border border-yellow-200'}`}>
                                                    Chuẩn bị ({isEngagement ? 'Ăn hỏi' : 'Cưới'})
                                                </button>
                                                <button onClick={() => onAction(c, usage.dayKey, 'pickup')} className={`px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 ${isEngagement ? 'bg-blue-100 text-blue-700' : 'bg-blue-50 text-blue-600 border border-blue-200'}`}>
                                                    Khách lấy ({isEngagement ? 'Ăn hỏi' : 'Cưới'})
                                                </button>
                                                <button onClick={() => onAction(c, usage.dayKey, 'return')} className={`px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 ${isEngagement ? 'bg-green-100 text-green-700' : 'bg-green-50 text-green-600 border border-green-200'}`}>
                                                    Khách trả ({isEngagement ? 'Ăn hỏi' : 'Cưới'})
                                                </button>
                                                {/* Cancel and Replace Buttons */}
                                                {onCancelBooking && (
                                                    <button
                                                        onClick={() => onCancelBooking(c, usage.dayKey)}
                                                        className="px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 bg-red-50 text-red-600 border border-red-200 flex items-center gap-1"
                                                        title="Hủy đặt trang phục này khỏi hợp đồng"
                                                    >
                                                        <XMarkIcon className="h-3 w-3" /> Hủy đặt
                                                    </button>
                                                )}
                                                {onReplaceItem && (
                                                    <button
                                                        onClick={() => onReplaceItem(c, usage.dayKey)}
                                                        className="px-3 py-1.5 text-xs font-bold rounded hover:opacity-80 bg-purple-50 text-purple-600 border border-purple-200 flex items-center gap-1"
                                                        title="Đổi sang sản phẩm khác"
                                                    >
                                                        <ArrowPathIcon className="h-3 w-3" /> Đổi đồ
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-[10px] text-gray-400 italic">
                                        Chế độ xem (Không có quyền thao tác)
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="text-xs text-gray-500 italic mb-4 bg-white p-2 rounded border border-dashed">Không có hợp đồng nào đang chờ xử lý với món đồ này.</p>
            )}

            {/* Manual Edit Mode */}
            {isEditing && canManageInventory && (
                <div className="pt-4 border-t border-blue-200 grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Vị trí (Kho/Tủ)</label>
                        <input type="text" value={editData.location} onChange={e => onEditDataChange('location', e.target.value)} className="w-full p-2 text-sm border rounded" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Trạng thái</label>
                        <select value={editData.status} onChange={e => onEditDataChange('status', e.target.value)} className="w-full p-2 text-sm border rounded">
                            <option value="Sẵn sàng">Sẵn sàng</option>
                            <option value="Chờ lấy">Chờ lấy (Đã đặt)</option>
                            <option value="Đang thuê">Đang thuê</option>
                            <option value="Bảo trì">Bảo trì / Giặt</option>
                            {/* Removed 'Loại bỏ' from simple edit dropdown to force use of the dedicated Delete button logic */}
                        </select>
                    </div>
                    {isDirector && (
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Giá thuê (VND)</label>
                            <CurrencyInput value={editData.price} onChange={(val) => onEditDataChange('price', val)} className="w-full p-2 text-sm border rounded font-mono font-bold text-green-600" />
                        </div>
                    )}
                    <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                        <button onClick={() => onReportIssue('broken')} className="text-orange-500 border border-orange-200 bg-orange-50 hover:bg-orange-100 px-3 py-2 rounded text-xs font-bold">Báo Hỏng / Giặt</button>
                        <div className="flex-grow"></div>
                        <button onClick={onSaveEdit} className="bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded text-sm font-bold">Lưu Cập Nhật</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffActionPanel;
