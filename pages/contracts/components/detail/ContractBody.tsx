
import React, { useMemo, useEffect, useState } from 'react';
import { Contract, SelectedContractItem, ComboPackage, EditHistoryRecord, DayCompletionStatus } from '../../../../types';
import { CollapsibleSection } from '../shared/LayoutComponents';
import CustomerInfoSection from '../formSections/CustomerInfoSection';
import CustomerInfoDisplay from '../display/CustomerInfoDisplay';
import { PencilIcon, TagIcon, ExclamationTriangleIcon, PlusIcon, CurrencyDollarIcon, TshirtIcon, ClockIcon, MapPinIcon, UserGroupIcon, CheckBadgeIcon, TrashIcon } from '../shared/Icons';
import CurrencyInput from '../../../../components/CurrencyInput';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import MemberInfoSection from '../selectedItems/MemberInfoSection';
import ShootDayInfoSection from '../selectedItems/ShootDayInfoSection';
import ShootDayDisplay from '../display/ShootDayDisplay';
import EventDayStudioPackageDetails from '../selectedItems/EventDayStudioPackageDetails';
import EventDaysDisplay from '../display/EventDaysDisplay';
import ProductHandoverSection from '../selectedItems/ProductHandoverSection';
import ProductHandoverDisplay from '../display/ProductHandoverDisplay';
import SelectedServicesList from '../selectedItems/SelectedServicesList';
import PaymentBreakdown from '../PaymentBreakdown';
import { useAuth } from '../../../../contexts/AuthContext';

interface ContractBodyProps {
    contract: Contract;
    localContract: Contract; // The contract state being edited
    isCancelled: boolean;
    editingSection: string | null;
    activeFocusField: string | null;
    canEditGeneral: boolean;
    canEditPhoto: boolean;
    canEditMakeup: boolean;
    canEditCostumes: boolean;
    canEditHandover: boolean;
    canEditProcess: boolean;
    canFinalizeHandover: boolean;
    canAssignPhoto: boolean;
    canAssignMakeup: boolean;
    showFinancials: boolean;
    showProductHandover: boolean;
    allComboPackages: ComboPackage[]; // Passed for selection

    // Handlers
    onEditRequest: (section: string) => void;
    onCancelEdit: () => void;
    onSaveSection: (section: string) => void;

    // Specific Update Handlers
    onCustomerInfoChange: (field: any, value: any) => void;
    onZaloGroupChange: (field: any, value: any) => void;
    onPackageChange: (newId: string) => void;
    onMemberInfoChange: (info: any) => void;
    onShootDayInfoChange: (info: any) => void;
    onStudioWeddingDetailsChange: (details: any) => void;
    onHandoverInfoChange: (info: any) => void;
    onUpdateListItems: (index: number, item: any) => void;
    onRemoveListItem: (index: number) => void;

    // Other Actions
    onDayCompletion: (context: any, team: any, staffId?: number) => void;
    onOpenReturnModal: (dayKey: any, mode: any) => void;
    onAddItemClick: () => void;
    onUpdateContract: (c: Contract) => void; // Passed through for deep updates
}

const EditHistoryDisplay: React.FC<{ history: EditHistoryRecord[] }> = ({ history }) => {
    const { checkPermission } = useAuth();
    // Restrict visibility strictly to Directors
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    // If not director, render nothing (completely hidden)
    if (!isDirector) return null;

    const visibleHistory = useMemo(() => {
        return [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [history]);

    const groupedHistory = useMemo(() => {
        const groups: Record<string, { icon: React.ReactNode, color: string, items: EditHistoryRecord[] }> = {
            'Tài chính': { icon: <CurrencyDollarIcon className="h-5 w-5" />, color: 'text-green-600 bg-green-50 border-green-200', items: [] },
            'Trang phục': { icon: <TshirtIcon className="h-5 w-5" />, color: 'text-purple-600 bg-purple-50 border-purple-200', items: [] },
            'Thời gian': { icon: <ClockIcon className="h-5 w-5" />, color: 'text-blue-600 bg-blue-50 border-blue-200', items: [] },
            'Địa điểm': { icon: <MapPinIcon className="h-5 w-5" />, color: 'text-red-600 bg-red-50 border-red-200', items: [] },
            'Nhân sự': { icon: <UserGroupIcon className="h-5 w-5" />, color: 'text-orange-600 bg-orange-50 border-orange-200', items: [] },
            'Thông tin chung': { icon: <PencilIcon className="h-5 w-5" />, color: 'text-gray-600 bg-gray-50 border-gray-200', items: [] }
        };

        visibleHistory.forEach(record => {
            const f = record.field.toLowerCase();
            let groupKey = 'Thông tin chung';

            if (f.includes('tiền') || f.includes('giá') || f.includes('thanh toán') || f.includes('bồi thường') || f.includes('cọc') || f.includes('phí')) groupKey = 'Tài chính';
            else if (f.includes('trang phục') || f.includes('váy') || f.includes('vest') || f.includes('áo dài') || f.includes('đồ') || f.includes('thuê thêm')) groupKey = 'Trang phục';
            else if (f.includes('ngày') || f.includes('giờ') || f.includes('lịch') || f.includes('thời gian')) groupKey = 'Thời gian';
            else if (f.includes('địa điểm') || f.includes('đ/c') || f.includes('vị trí')) groupKey = 'Địa điểm';
            else if (f.includes('nhân sự') || f.includes('phụ trách') || f.includes('makeup') || f.includes('photo')) groupKey = 'Nhân sự';

            groups[groupKey].items.push(record);
        });

        return Object.entries(groups).filter(([, group]) => group.items.length > 0);
    }, [visibleHistory]);

    if (visibleHistory.length === 0) {
        return <p className="text-xs text-gray-500 italic p-4 text-center">Chưa có lịch sử chỉnh sửa nào.</p>;
    }

    return (
        <div className="space-y-4">
            {groupedHistory.map(([groupName, groupData]) => (
                <div key={groupName} className="border border-app rounded-lg overflow-hidden">
                    <div className={`px-3 py-2 text-sm font-bold flex items-center gap-2 border-b border-app ${groupData.color}`}>
                        {groupData.icon}
                        <span>{groupName}</span>
                        <span className="ml-auto text-xs bg-white/50 px-2 py-0.5 rounded-full">{groupData.items.length}</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-gray-50 dark:bg-gray-800/50 text-gray-500">
                                <tr>
                                    <th className="px-3 py-2 w-32">Thời gian</th>
                                    <th className="px-3 py-2 w-32">Người sửa</th>
                                    <th className="px-3 py-2">Chi tiết thay đổi</th>
                                    <th className="px-3 py-2 text-right w-1/4">Cũ &rarr; Mới</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700 bg-white dark:bg-gray-900">
                                {groupData.items.map((record, index) => (
                                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                                        <td className="px-3 py-2 text-gray-500 font-mono">
                                            {new Date(record.date).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                        </td>
                                        <td className="px-3 py-2 font-medium">
                                            <div className="text-app-primary">{record.user}</div>
                                            {/* Removed Team display for cleaner look in body */}
                                        </td>
                                        <td className="px-3 py-2 text-app-secondary font-medium">
                                            {record.field}
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <div className="flex flex-col items-end gap-0.5">
                                                <span className="text-red-500 line-through decoration-red-300 decoration-1 opacity-70 text-[10px] max-w-[200px] truncate" title={String(record.oldValue)}>
                                                    {String(record.oldValue)}
                                                </span>
                                                <span className="text-green-600 font-bold max-w-[200px] truncate" title={String(record.newValue)}>
                                                    {String(record.newValue)}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ))}
        </div>
    );
};

// Lightweight Adjustment Section — only shows price adjustments and action buttons
const AdjustmentSection: React.FC<{
    mainPackageItem: SelectedContractItem;
    mainPackageIndex: number;
    onUpdateItem: (index: number, updatedItem: SelectedContractItem) => void;
    canEdit: boolean;
    onAddItemClick: () => void;
}> = ({ mainPackageItem, mainPackageIndex, onUpdateItem, canEdit, onAddItemClick }) => {
    const [isAddingAdjustment, setIsAddingAdjustment] = useState(false);
    const [newAdjReason, setNewAdjReason] = useState('');
    const [newAdjAmount, setNewAdjAmount] = useState(0);
    const [adjMode, setAdjMode] = useState<'surcharge' | 'discount'>('surcharge');
    const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');

    const adjustments = mainPackageItem.priceAdjustments || [];
    const packagePrice = ('salePrice' in mainPackageItem.item ? (mainPackageItem.item as any).salePrice : mainPackageItem.item.price) || 0;

    const handleAddAdjustment = () => {
        if (!newAdjReason.trim() || newAdjAmount === 0) return;
        let finalAmount: number;
        let reason = newAdjReason.trim();
        if (adjMode === 'surcharge') {
            finalAmount = Math.abs(newAdjAmount);
        } else {
            if (discountType === 'percent') {
                finalAmount = -Math.abs(Math.round(packagePrice * newAdjAmount / 100));
                reason = `${reason} (${newAdjAmount}%)`;
            } else {
                finalAmount = -Math.abs(newAdjAmount);
            }
        }
        const updatedItem = {
            ...mainPackageItem,
            priceAdjustments: [...adjustments, { reason, amount: finalAmount }],
        };
        onUpdateItem(mainPackageIndex, updatedItem);
        setNewAdjReason('');
        setNewAdjAmount(0);
        setIsAddingAdjustment(false);
    };

    const handleRemoveAdjustment = (index: number) => {
        const updatedItem = {
            ...mainPackageItem,
            priceAdjustments: adjustments.filter((_, i) => i !== index),
        };
        onUpdateItem(mainPackageIndex, updatedItem);
    };

    return (
        <div className="p-3 space-y-3">
            {/* Existing Adjustments */}
            {adjustments.length > 0 && (
                <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded border border-orange-200 dark:border-orange-800">
                    <p className="text-[10px] uppercase font-bold text-orange-800 dark:text-orange-200 mb-1">Các khoản điều chỉnh / Phụ phí:</p>
                    <div className="space-y-1">
                        {adjustments.map((adj, i) => (
                            <div key={i} className="flex justify-between items-center text-xs text-orange-700 dark:text-orange-300 group">
                                <span>• {adj.reason}</span>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold">{adj.amount > 0 ? '+' : ''}{adj.amount.toLocaleString()} đ</span>
                                    {canEdit && !adj.reason.startsWith('Nâng cấp') && !adj.reason.startsWith('Trừ tiền:') && (
                                        <button type="button" onClick={() => handleRemoveAdjustment(i)} className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <TrashIcon className="h-3 w-3" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Add Adjustment Button / Form */}
            {canEdit && (
                <>
                    {isAddingAdjustment ? (
                        <div className="bg-white dark:bg-gray-800 p-3 rounded border border-blue-200 dark:border-blue-800 space-y-2">
                            <div className="flex items-center gap-2">
                                <button type="button"
                                    onClick={() => setAdjMode('surcharge')}
                                    className={`text-xs px-3 py-1 rounded font-bold ${adjMode === 'surcharge' ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600'}`}
                                >Phát sinh</button>
                                <button type="button"
                                    onClick={() => setAdjMode('discount')}
                                    className={`text-xs px-3 py-1 rounded font-bold ${adjMode === 'discount' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                                >Giảm giá</button>
                            </div>
                            <div className="flex items-end gap-2">
                                {adjMode === 'discount' && (
                                    <div className="flex-shrink-0">
                                        <label className="text-[10px] text-gray-500 block mb-0.5">Loại</label>
                                        <select
                                            value={discountType}
                                            onChange={e => setDiscountType(e.target.value as 'fixed' | 'percent')}
                                            className="text-xs p-1.5 border rounded bg-app-card border-app text-app-primary w-24"
                                        >
                                            <option value="fixed">Số tiền</option>
                                            <option value="percent">% giá gói</option>
                                        </select>
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <label className="text-[10px] text-gray-500 block mb-0.5">Lý do</label>
                                    <input
                                        type="text"
                                        placeholder="Nhập lý do..."
                                        value={newAdjReason}
                                        onChange={e => setNewAdjReason(e.target.value)}
                                        className="text-xs p-1.5 border rounded bg-app-card border-app text-app-primary w-full"
                                    />
                                </div>
                                <div className="flex-shrink-0">
                                    <label className="text-[10px] text-gray-500 block mb-0.5">
                                        {adjMode === 'discount' && discountType === 'percent' ? '% giảm' : 'Số tiền'}
                                    </label>
                                    <CurrencyInput
                                        value={String(newAdjAmount)}
                                        onChange={val => setNewAdjAmount(Number(val))}
                                        className="text-xs p-1.5 border rounded text-right bg-app-card border-app text-app-primary w-28"
                                        placeholder={adjMode === 'discount' && discountType === 'percent' ? '%' : '0'}
                                    />
                                </div>
                                <div className="flex-shrink-0 flex gap-1 pb-px">
                                    <button type="button" onClick={handleAddAdjustment} className="bg-green-600 text-white px-3 py-1.5 rounded text-xs font-bold">Lưu</button>
                                    <button type="button" onClick={() => setIsAddingAdjustment(false)} className="bg-gray-300 text-gray-700 px-3 py-1.5 rounded text-xs">Hủy</button>
                                </div>
                            </div>
                            {adjMode === 'discount' && discountType === 'percent' && newAdjAmount !== 0 && (
                                <p className="text-[10px] text-gray-500 text-right">
                                    = -{Math.abs(Math.round(packagePrice * newAdjAmount / 100)).toLocaleString()} đ (trên giá {packagePrice.toLocaleString()} đ)
                                </p>
                            )}
                        </div>
                    ) : (
                        <div className="text-center">
                            <button type="button" onClick={() => setIsAddingAdjustment(true)} className="text-xs text-blue-600 hover:underline font-medium">
                                + Thêm Phụ phí / Điều chỉnh
                            </button>
                        </div>
                    )}

                    {/* Add New Service/Product Button */}
                    <div className="pt-2 border-t border-app flex justify-center">
                        <button
                            onClick={onAddItemClick}
                            className="px-5 py-1.5 bg-blue-600 text-white font-bold rounded-full shadow-md hover:bg-blue-700 flex items-center gap-2 transition-transform active:scale-95 text-sm"
                        >
                            <PlusIcon className="h-4 w-4" /> Thêm Dịch vụ / Sản phẩm Mới
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

const ContractBody: React.FC<ContractBodyProps> = ({
    contract, localContract, isCancelled, editingSection, activeFocusField,
    canEditGeneral, canEditPhoto, canEditMakeup, canEditCostumes, canEditHandover, canEditProcess, canFinalizeHandover,
    canAssignPhoto, canAssignMakeup, showFinancials, showProductHandover, allComboPackages,
    onEditRequest, onCancelEdit, onSaveSection,
    onCustomerInfoChange, onZaloGroupChange, onPackageChange, onMemberInfoChange,
    onShootDayInfoChange, onStudioWeddingDetailsChange, onHandoverInfoChange,
    onUpdateListItems, onRemoveListItem, onDayCompletion, onOpenReturnModal, onAddItemClick, onUpdateContract
}) => {

    const { user } = useAuth();

    // Photo/Makeup restriction: Hide service list and price adjustments
    const { checkPermission } = useAuth();
    const isDirectorRole = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isPhotoOrMakeup = !isDirectorRole && (user?.team === 'Photo' || user?.team === 'Makeup');

    // --- AUTO EDIT LOGIC ---
    // --- AUTO EDIT & SCROLL LOGIC ---
    // NOTE: When activeFocusField is set from notification, only SCROLL but DO NOT auto-edit
    // This keeps the contract in VIEW mode instead of EDIT mode
    useEffect(() => {
        if (activeFocusField) {
            // 1. Scroll Logic
            let targetId = '';
            if (activeFocusField.startsWith('customerInfo')) targetId = 'section-customerInfo';
            else if (activeFocusField.startsWith('packageInfo')) targetId = 'section-packageInfo';
            else if (activeFocusField.startsWith('shootDayInfo')) targetId = 'section-shootDayInfo';
            else if (activeFocusField.startsWith('studioWeddingDetails') || activeFocusField.startsWith('engagementDay') || activeFocusField.startsWith('weddingDay')) targetId = 'section-studioWeddingDetails';
            else if (activeFocusField.startsWith('productHandoverInfo')) targetId = 'section-productHandoverInfo';

            if (targetId) {
                // Wait for expansion animation/rendering
                setTimeout(() => {
                    const el = document.getElementById(targetId);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        el.classList.add('ring-2', 'ring-blue-500', 'ring-offset-4', 'rounded-lg');
                        setTimeout(() => el.classList.remove('ring-2', 'ring-blue-500', 'ring-offset-4', 'rounded-lg'), 2000);
                    }
                }, 300);
            }

            // 2. Auto-Edit Logic - DISABLED for view-only mode from notification
            // Staff from notification should view contract, not auto-enter edit mode
            // If needed, uncomment the block below to re-enable auto-edit
            /*
            if (!editingSection) {
                if (activeFocusField.startsWith('customerInfo')) {
                    if (canEditGeneral) onEditRequest('customerInfo');
                } else if (activeFocusField.startsWith('shootDayInfo')) {
                    if (!activeFocusField.includes('completionStatus') && (canEditPhoto || canEditMakeup || canEditCostumes || canEditGeneral)) {
                        onEditRequest('shootDayInfo');
                    }
                } else if (activeFocusField.startsWith('engagementDay') || activeFocusField.startsWith('weddingDay') || activeFocusField.startsWith('studioWeddingDetails')) {
                    if (!activeFocusField.includes('completionStatus') && (canEditPhoto || canEditMakeup || canEditCostumes || canEditGeneral)) {
                        onEditRequest('studioWeddingDetails');
                    }
                } else if (activeFocusField.startsWith('productHandoverInfo')) {
                    if (!activeFocusField.includes('productHandoverStatus') && !activeFocusField.includes('statusAction')) {
                        if (canEditHandover) onEditRequest('productHandoverInfo');
                    }
                }
            }
            */
        }
    }, [activeFocusField, editingSection, canEditGeneral, canEditPhoto, canEditMakeup, canEditCostumes, canEditHandover]);


    const mainPackageItem = localContract.items.find(i => i.type === 'Gói Combo');
    const pkg = mainPackageItem?.item as ComboPackage;
    const { engagementDay, weddingDay } = mainPackageItem?.studioWeddingDetails || {};

    const renderCustomerInfoSection = () => (
        <div className="space-y-4">
            {editingSection === 'customerInfo' ? (
                <div className="space-y-4 p-4 bg-white dark:bg-gray-900 border border-app rounded-md">
                    <CustomerInfoSection customerInfo={localContract.customerInfo} onCustomerInfoChange={onCustomerInfoChange} fieldsetClassName="" legendClassName="sr-only" focusField={activeFocusField} />
                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700 mt-4"><button onClick={onCancelEdit} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium transition-colors">Hủy</button><button onClick={() => onSaveSection('customerInfo')} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors">Lưu thay đổi</button></div>
                </div>
            ) : (
                <div className="p-4"><div className="flex justify-between items-start mb-4"><div className="flex-1"><CustomerInfoDisplay customerInfo={localContract.customerInfo} onEditRequest={onEditRequest} /></div>{canEditGeneral && (<button onClick={() => onEditRequest('customerInfo')} className="text-app-secondary hover:text-[var(--color-accent-600)] p-1"><PencilIcon className="h-5 w-5" /></button>)}</div><div className="mt-4 pt-4 border-t border-app"><div className="flex justify-between items-center mb-2"><h4 className="text-sm font-bold text-app-primary">Nhóm Zalo CSKH (Cấu hình)</h4>{editingSection === 'zaloGroup' ? (<div className="flex gap-2"><button onClick={onCancelEdit} className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 text-xs font-medium text-gray-700">Hủy</button><button onClick={() => onSaveSection('zaloGroup')} className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-sm">Lưu</button></div>) : canEditGeneral && (<button onClick={() => onEditRequest('zaloGroup')} className="text-app-secondary hover:text-[var(--color-accent-600)]"><PencilIcon className="h-4 w-4" /></button>)}</div>{editingSection === 'zaloGroup' ? (<div className="space-y-2"><div><label className="text-xs font-medium text-app-secondary">Tên nhóm</label><input type="text" value={localContract.zaloGroup?.name || ''} onChange={e => onZaloGroupChange('name', e.target.value)} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary" data-focus-id="zaloGroup.name" /></div><div><label className="text-xs font-medium text-app-secondary">Link nhóm (nếu có)</label><input type="text" value={localContract.zaloGroup?.link || ''} onChange={e => onZaloGroupChange('link', e.target.value)} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary" placeholder="https://zalo.me/g/..." /></div></div>) : (<div className="text-sm text-app-secondary"><p><span className="font-semibold">Tên:</span> {localContract.zaloGroup?.name || 'Chưa đặt'}</p><p className="truncate"><span className="font-semibold">Link:</span> {localContract.zaloGroup?.link || 'Chưa có'}</p></div>)}</div></div>
            )}
        </div>
    );

    const renderPackageInfoSection = () => {
        if (!mainPackageItem) return null;
        const currentPkgId = mainPackageItem.item.id;
        const currentPkgName = mainPackageItem.item.name;
        const currentCategory = (mainPackageItem.item as ComboPackage).category;
        const currentPrice = 'salePrice' in mainPackageItem.item ? mainPackageItem.item.salePrice : 0;
        const isEditing = editingSection === 'packageInfo';

        return (
            <div className="p-4 bg-purple-50 dark:bg-purple-900/10 rounded-lg">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h4 className="font-bold text-app-primary flex items-center gap-2">
                            <TagIcon className="h-4 w-4 text-purple-600" />
                            Gói dịch vụ: {currentPkgName}
                        </h4>
                        <p className="text-xs text-app-secondary mt-0.5">Giá gói: {currentPrice.toLocaleString('vi-VN')} đ</p>
                    </div>
                    {canEditGeneral && !isEditing && (
                        <button onClick={() => onEditRequest('packageInfo')} className="text-xs font-bold text-purple-600 hover:text-purple-800 bg-white dark:bg-gray-800 border border-purple-200 px-3 py-1.5 rounded-md shadow-sm">
                            <PencilIcon className="h-3 w-3 inline mr-1" /> Sửa / Đổi gói
                        </button>
                    )}
                </div>

                {isEditing ? (
                    <div className="space-y-4 pt-2 border-t border-purple-200">
                        <div>
                            <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1 block">Chọn Gói Dịch vụ Mới (Cùng nhóm {currentCategory})</label>
                            <SmartSearchSelect
                                value={currentPkgId}
                                onChange={onPackageChange}
                                options={allComboPackages
                                    .filter(p => p.category === currentCategory)
                                    .map(p => ({
                                        value: p.id,
                                        label: `${p.name} - ${p.category} (${p.salePrice.toLocaleString()}đ)`
                                    }))
                                }
                                placeholder="Tìm kiếm gói chụp..."
                                className="block w-full text-sm p-2 border rounded-md bg-white dark:bg-gray-800 border-app text-app-primary"
                            />
                            <div className="mt-2 p-2 bg-yellow-50 text-yellow-800 text-xs rounded border border-yellow-200 flex items-start gap-2">
                                <ExclamationTriangleIcon className="h-4 w-4 shrink-0 mt-0.5" />
                                <span><strong>Lưu ý:</strong> Đổi gói sẽ <strong>làm mới</strong> danh sách sản phẩm in và các thiết lập mặc định theo gói mới. Mã hợp đồng sẽ được tự động cập nhật.</span>
                            </div>
                        </div>
                        <div className="pt-2">
                            <MemberInfoSection
                                pkgCategory={(mainPackageItem.item as ComboPackage).category}
                                memberInfo={mainPackageItem.memberInfo || {}}
                                onMemberInfoChange={onMemberInfoChange}
                                customerInfo={localContract.customerInfo}
                            />
                        </div>
                        <div className="flex justify-end gap-3 pt-4 border-t border-purple-200 mt-2">
                            <button onClick={onCancelEdit} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium transition-colors">Hủy</button>
                            <button onClick={() => onSaveSection('packageInfo')} className="px-6 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-md transition-colors">Lưu & Cập nhật Mã HĐ</button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-2 mt-2 pt-2 border-t border-purple-200">
                        <div className="text-sm text-gray-700 dark:text-gray-300">
                            {(mainPackageItem.memberInfo?.brideName || mainPackageItem.memberInfo?.groomName) ? (
                                <p>
                                    {mainPackageItem.memberInfo.brideName && <span className="mr-3"><strong>CD:</strong> {mainPackageItem.memberInfo.brideName}</span>}
                                    {mainPackageItem.memberInfo.groomName && <span><strong>CR:</strong> {mainPackageItem.memberInfo.groomName}</span>}
                                </p>
                            ) : mainPackageItem.memberInfo?.members ? (
                                <p>
                                    <strong>Thành viên:</strong> {mainPackageItem.memberInfo.members.length} người
                                    <span className="text-xs text-gray-500 ml-2">({mainPackageItem.memberInfo.members.map((m: any) => m.role).join(', ')})</span>
                                </p>
                            ) : null}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const renderShootDaySection = () => (
        <div className="p-4">
            <div className="flex justify-end mb-2">
                {editingSection !== 'shootDayInfo' && (canEditPhoto || canEditMakeup || canEditCostumes) && (<button onClick={() => onEditRequest('shootDayInfo')} className="text-app-secondary hover:text-[var(--color-accent-600)] p-1"><PencilIcon className="h-5 w-5" /></button>)}
            </div>
            {editingSection === 'shootDayInfo' ? (
                <div className="space-y-4">
                    <ShootDayInfoSection
                        pkg={pkg}
                        shootDayInfo={mainPackageItem!.shootDayInfo!}
                        memberInfo={mainPackageItem!.memberInfo || {}}
                        onShootDayInfoChange={onShootDayInfoChange}
                        focusField={activeFocusField}
                        contractId={contract.id}
                        canEditPhoto={canEditPhoto}
                        canEditMakeup={canEditMakeup}
                        canEditCostumes={canEditCostumes}
                        canAssignPhoto={canAssignPhoto}
                        canAssignMakeup={canAssignMakeup}
                        studioWeddingDetails={mainPackageItem?.studioWeddingDetails} // Pass details for date suggestion
                        onConfirmCompletion={(team, staffId) => onDayCompletion('shootDay', team, staffId)}
                    />
                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700 mt-4">
                        <button onClick={onCancelEdit} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium transition-colors">Hủy</button>
                        <button onClick={() => onSaveSection('shootDayInfo')} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors">Lưu thay đổi</button>
                    </div>
                </div>
            ) : (
                // Direct call to onDayCompletion, no extra wrapper
                <ShootDayDisplay
                    item={mainPackageItem!}
                    onEditRequest={onEditRequest}
                    onConfirmCompletion={(team, staffId) => onDayCompletion('shootDay', team, staffId)}
                />
            )}
        </div>
    );

    const renderEventDaysSection = () => (
        <div className="p-4"><div className="flex justify-end mb-2">{editingSection !== 'studioWeddingDetails' && (canEditPhoto || canEditMakeup || canEditCostumes) && (<button onClick={() => onEditRequest('studioWeddingDetails')} className="text-app-secondary hover:text-[var(--color-accent-600)] p-1"><PencilIcon className="h-5 w-5" /></button>)}</div>{editingSection === 'studioWeddingDetails' ? (<div className="space-y-4"><EventDayStudioPackageDetails pkg={pkg} details={mainPackageItem!.studioWeddingDetails!} memberInfo={mainPackageItem!.memberInfo || {}} onChange={(newDetails) => { if (mainPackageItem) { onStudioWeddingDetailsChange(newDetails); } }} focusField={activeFocusField} contractId={contract.id} canEditPhoto={canEditPhoto} canEditMakeup={canEditMakeup} canEditCostumes={canEditCostumes} canAssignPhoto={canAssignPhoto} canAssignMakeup={canAssignMakeup} /><div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700 mt-4"><button onClick={onCancelEdit} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium transition-colors">Hủy</button><button onClick={() => onSaveSection('studioWeddingDetails')} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors">Lưu thay đổi</button></div></div>) : (<EventDaysDisplay contract={localContract} onEditRequest={onEditRequest} onUpdateContract={onUpdateContract} onOpenReturnModal={onOpenReturnModal} canEditProcess={canEditProcess} canEditMakeup={canEditMakeup} canEditCostumes={canEditCostumes} canEditPhoto={canEditPhoto} onConfirmCompletion={onDayCompletion} showFinancials={showFinancials} focusField={activeFocusField} />)}</div>
    );

    const renderHandoverSection = () => (
        <div className="p-4"><div className="flex justify-end mb-2">{editingSection !== 'productHandoverInfo' && canEditHandover && (<button onClick={() => onEditRequest('productHandoverInfo')} className="text-app-secondary hover:text-[var(--color-accent-600)] p-1"><PencilIcon className="h-5 w-5" /></button>)}</div>{editingSection === 'productHandoverInfo' ? (<div className="space-y-4"><ProductHandoverSection pkg={pkg} handoverInfo={mainPackageItem!.productHandoverInfo!} onHandoverInfoChange={onHandoverInfoChange} shootDayDate={mainPackageItem!.shootDayInfo?.date} isFarApart={false} engagementPickupDate={engagementDay?.pickupDate} weddingPickupDate={weddingDay?.pickupDate} weddingDate={weddingDay?.date} focusField={activeFocusField} contractId={localContract.id} /><div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700 mt-4"><button onClick={onCancelEdit} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 font-medium transition-colors">Hủy</button><button onClick={() => onSaveSection('productHandoverInfo')} className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors">Lưu thay đổi</button></div></div>) : (<ProductHandoverDisplay contract={localContract} handoverInfo={mainPackageItem!.productHandoverInfo!} pkg={pkg} onEditRequest={onEditRequest} onFindAndAssignDriveLinks={() => { }} onUpdateContract={onUpdateContract} canEdit={canEditHandover} canEditProcess={canEditProcess} canFinalizeHandover={canFinalizeHandover} showFinancials={showFinancials} />)}</div>
    );

    return (
        <div className={`w-full md:w-3/4 overflow-y-auto h-full p-6 space-y-6 ${isCancelled ? 'pt-12 opacity-80 pointer-events-none select-text' : ''}`}>

            {/* Customer Info */}
            {/* Customer Info */}
            <div id="section-customerInfo">
                <CollapsibleSection title="Thông tin khách hàng" defaultOpen={false}>
                    {renderCustomerInfoSection()}
                </CollapsibleSection>
            </div>

            {/* Combo Details (If Applicable) */}
            {mainPackageItem ? (
                <>
                    {/* NEW SECTION: Package & Member Info */}
                    <div id="section-packageInfo">
                        <CollapsibleSection title="Thông tin Gói dịch vụ & Thành viên" defaultOpen={true}>
                            {renderPackageInfoSection()}
                        </CollapsibleSection>
                    </div>

                    <div id="section-shootDayInfo">
                        <CollapsibleSection
                            key={activeFocusField || 'shootDay-default'}
                            title="Chi tiết Gói chụp & Lịch trình"
                            defaultOpen={!!activeFocusField && (activeFocusField.startsWith('shootDayInfo') || activeFocusField.includes('completionStatus'))}
                        >
                            {renderShootDaySection()}
                        </CollapsibleSection>
                    </div>

                    {mainPackageItem.studioWeddingDetails && (
                        <div id="section-studioWeddingDetails">
                            <CollapsibleSection
                                title="Chi tiết ngày tổ chức (Ăn hỏi/Cưới)"
                                // AUTO-EXPAND LOGIC: Check if focusField targets event days
                                defaultOpen={!!activeFocusField && (activeFocusField.startsWith('engagementDay') || activeFocusField.startsWith('weddingDay') || activeFocusField.startsWith('studioWeddingDetails'))}
                            >
                                {renderEventDaysSection()}
                            </CollapsibleSection>
                        </div>
                    )}

                    {showProductHandover && mainPackageItem.productHandoverInfo && (
                        <div id="section-productHandoverInfo">
                            <CollapsibleSection
                                title="Bàn giao Sản phẩm"
                                defaultOpen={!!activeFocusField && activeFocusField.startsWith('productHandoverInfo')}
                            >
                                {renderHandoverSection()}
                            </CollapsibleSection>
                        </div>
                    )}
                </>
            ) : (
                /* SINGLE SERVICE VIEW: Show SelectedServicesList directly and open by default */
                <div className="space-y-4">
                    <CollapsibleSection title="Chi tiết Dịch vụ Lẻ & Lịch trình" defaultOpen={true} className="bg-white border-app">
                        <div className="p-4">
                            <SelectedServicesList
                                items={localContract.items}
                                onUpdateItem={onUpdateListItems}
                                onRemoveItem={onRemoveListItem}
                                customerInfo={localContract.customerInfo}
                                contractId={contract.id}
                                onSave={() => onSaveSection('singleServiceUpdate')}
                            />
                            {canEditGeneral && (
                                <div className="mt-4 pt-4 border-t border-app flex justify-center gap-4">
                                    <button
                                        onClick={onAddItemClick}
                                        className="px-6 py-2 bg-blue-600 text-white font-bold rounded-full shadow-md hover:bg-blue-700 flex items-center gap-2 transition-transform active:scale-95"
                                    >
                                        <PlusIcon className="h-5 w-5" /> Thêm Dịch vụ / Sản phẩm Mới
                                    </button>
                                    <button
                                        onClick={() => onSaveSection('singleServiceUpdate')} // Trigger save & Zalo update
                                        className="px-6 py-2 bg-green-600 text-white font-bold rounded-full shadow-md hover:bg-green-700 flex items-center gap-2 transition-transform active:scale-95"
                                    >
                                        <CheckBadgeIcon className="h-5 w-5" /> Lưu chỉnh sửa
                                    </button>
                                </div>
                            )}
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {/* NEW SECTION: SERVICE & PRICE ADJUSTMENTS - For Combo Packages Only (Hidden for Photo/Makeup roles if strictly restricted, but user logic says !isPhotoOrMakeup) */}
            {/* If it's a specific package workflow, we show this list at the bottom for EXTRA services. 
                For SingleService workflow (above), we already showed the list. 
            */}
            {mainPackageItem && !isPhotoOrMakeup && (
                <CollapsibleSection title="Dịch vụ phát sinh & Điều chỉnh giá" defaultOpen={false} className="bg-yellow-50 dark:bg-yellow-900/10">
                    <AdjustmentSection
                        mainPackageItem={mainPackageItem}
                        mainPackageIndex={localContract.items.findIndex(i => i.type === 'Gói Combo')}
                        onUpdateItem={onUpdateListItems}
                        canEdit={canEditGeneral}
                        onAddItemClick={onAddItemClick}
                    />
                </CollapsibleSection>
            )}

            {/* Payment Breakdown (Conditional) */}
            {showFinancials && (
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-app">
                    <PaymentBreakdown items={localContract.items} cachedConfig={localContract.cachedConfig} />
                </div>
            )}

            {/* Edit History Section (Role Restricted) */}
            <CollapsibleSection title="Lịch sử chỉnh sửa (Log)" defaultOpen={false} className="bg-gray-50 dark:bg-gray-800/50">
                <EditHistoryDisplay history={localContract.editHistory} />
            </CollapsibleSection>
        </div>
    );
};

export default ContractBody;
