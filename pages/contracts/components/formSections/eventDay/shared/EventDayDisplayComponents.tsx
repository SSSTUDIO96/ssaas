
import React, { useMemo } from 'react';
import { SelectedItemCostume } from '../../../../../../types';
import { useInventory } from '../../../../../../contexts/AppContext';
import CurrencyInput from '../../../../../../components/CurrencyInput';
import { initialInventoryItems } from '../../../../../../data/inventoryData';
// Fix import path: go up 3 levels to 'components', then into 'shared/Icons'
import { ArchiveBoxIcon, SparklesIcon } from '../../../shared/Icons';

// Local Icons to avoid circular deps or complex imports if they are simple
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);
const PlusCircleIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>);

export const NoteEditor: React.FC<{
    note?: string;
    onChange: (note: string) => void;
    focusId?: string;
    placeholder?: string;
    className?: string;
}> = ({ note, onChange, focusId, placeholder, className }) => {
    return (
        <input
            type="text"
            data-focus-id={focusId}
            value={note || ''}
            onChange={e => onChange(e.target.value)}
            className={`block w-full text-xs p-1.5 border border-dashed border-gray-300 rounded bg-gray-50 focus:bg-white focus:border-blue-400 focus:ring-0 placeholder-gray-400 ${className}`}
            placeholder={placeholder || "+ Thêm ghi chú"}
        />
    );
};

interface GroupedCostumeDisplayProps {
    items: SelectedItemCostume[];
    isRental?: boolean;
    onUpdateItem?: (variantIds: string | string[], updates: Partial<SelectedItemCostume>) => void;
    onRemoveItem?: (variantIds: string | string[]) => void;
    onAddMore?: () => void;
    readOnly?: boolean;
    smartPriceDisplay?: boolean;
    maxBrideDressValue?: number;
    showFinancials?: boolean;
    onManageAccessories?: (mainItemVariantIds: string[]) => void; // New prop for managing accessories
    onCancelItem?: (variantIds: string[], item: SelectedItemCostume) => void; // NEW: Cancel action for QR workflow
    onReplaceItem?: (variantIds: string[], currentItem: SelectedItemCostume) => void; // NEW: Replace action for QR workflow
    enableQRActions?: boolean; // NEW: Flag to show Cancel/Replace buttons instead of Delete
}

// Helper interface for the grouped view
type GroupedRow = SelectedItemCostume & {
    componentIds: string[]; // List of variantIds included in this row
    totalQuantity: number;
    locations: string[]; // List of unique locations
    aggregatedAccessories: { name: string; quantity: number }[]; // Aggregated accessores
};

export const GroupedCostumeDisplay: React.FC<GroupedCostumeDisplayProps> = ({ items, isRental = false, onUpdateItem, onRemoveItem, onAddMore, readOnly = false, smartPriceDisplay = false, maxBrideDressValue = 0, showFinancials = true, onManageAccessories, onCancelItem, onReplaceItem, enableQRActions = false }) => {
    const { inventoryItems } = useInventory();

    // Fallback if context not ready yet
    const inventorySource = inventoryItems.length > 0 ? inventoryItems : initialInventoryItems;

    const getItemDetails = (itemId: string) => {
        return inventorySource.find(i => i.id === itemId) || initialInventoryItems.find(i => i.id === itemId);
    };

    // Constant classes for consistent height
    const controlHeightClass = "h-8";
    const inputBaseClass = `block w-full text-xs px-2 border rounded bg-white border-app text-app-primary focus:ring-1 focus:ring-blue-500 focus:border-blue-500 ${controlHeightClass}`;

    // --- GROUPING LOGIC ---
    const groupedItems = useMemo(() => {
        const groups: Record<string, GroupedRow> = {};

        items.forEach(item => {
            // Key based on Inventory ID + Size to group identical products
            const key = `${item.inventoryItemId}_${item.size || 'FS'}`;

            // Find location
            const masterItem = inventorySource.find(i => i.id === item.inventoryItemId);
            const variant = masterItem?.variants.find(v => v.id === item.variantId);
            const location = variant?.location || '---';

            if (!groups[key]) {
                groups[key] = {
                    ...item,
                    componentIds: [item.variantId],
                    totalQuantity: item.quantity,
                    locations: [location],
                    aggregatedAccessories: []
                };
            } else {
                groups[key].componentIds.push(item.variantId);
                groups[key].totalQuantity += item.quantity;
                if (!groups[key].locations.includes(location)) {
                    groups[key].locations.push(location);
                }
            }

            // Aggregate accessories for display
            if (item.accessories && item.accessories.length > 0) {
                const accMap = new Map<string, number>();
                item.accessories.forEach(acc => {
                    accMap.set(acc.name, (accMap.get(acc.name) || 0) + acc.quantity);
                });
                // Merge into group aggregate (simple merge for display purposes)
                // Note: In detailed editing, we might need per-item breakdown, but for display, summing up is fine.
                const currentGroupAccs = new Map<string, number>();
                groups[key].aggregatedAccessories.forEach(a => currentGroupAccs.set(a.name, a.quantity));

                accMap.forEach((qty, name) => {
                    currentGroupAccs.set(name, (currentGroupAccs.get(name) || 0) + qty);
                });

                groups[key].aggregatedAccessories = Array.from(currentGroupAccs).map(([name, quantity]) => ({ name, quantity }));
            }
        });

        return Object.values(groups);
    }, [items, inventorySource]);

    // --- BATCH ACTIONS ---
    const handleBatchUpdate = (row: GroupedRow, updates: Partial<SelectedItemCostume>) => {
        if (!onUpdateItem) return;
        onUpdateItem(row.componentIds, updates);
    };

    const handleBatchRemove = (row: GroupedRow) => {
        if (!onRemoveItem) return;
        onRemoveItem(row.componentIds);
    };

    // --- QR WORKFLOW ACTIONS ---
    const handleCancel = (row: GroupedRow) => {
        if (!onCancelItem) return;

        const itemName = `${row.name} (${row.size || 'FS'})`;
        const confirmMessage = row.totalQuantity > 1
            ? `Bạn có chắc muốn hủy chọn "${itemName}" (${row.totalQuantity} bộ)?`
            : `Bạn có chắc muốn hủy chọn "${itemName}"?`;

        if (window.confirm(confirmMessage)) {
            onCancelItem(row.componentIds, {
                inventoryItemId: row.inventoryItemId,
                variantId: row.variantId,
                name: row.name,
                size: row.size,
                quantity: row.totalQuantity,
                rentalPrice: row.rentalPrice,
                source: row.source
            });
        }
    };

    const handleReplace = (row: GroupedRow) => {
        if (!onReplaceItem) return;

        // Pass complete item details to parent for replacement modal
        onReplaceItem(row.componentIds, {
            inventoryItemId: row.inventoryItemId,
            variantId: row.variantId,
            name: row.name,
            size: row.size,
            quantity: row.totalQuantity,
            rentalPrice: row.rentalPrice,
            discountType: row.discountType,
            discountValue: row.discountValue,
            groupNote: row.groupNote,
            source: row.source,
            accessories: row.aggregatedAccessories
        });
    };


    if (!items || items.length === 0) {
        return null;
    }

    return (
        <div className="border border-app rounded-lg overflow-hidden bg-white dark:bg-gray-800 shadow-sm mt-2">
            <div className="overflow-x-auto">
                <table className="w-full text-xs text-left text-app-primary">
                    <thead className="bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 font-bold uppercase tracking-wider border-b border-app">
                        <tr>
                            <th className="p-3 min-w-[200px]">Sản phẩm & Ghi chú</th>
                            <th className="p-3 text-center w-16">Size</th>
                            <th className="p-3 text-center w-16">SL</th>
                            <th className="p-3 text-center">Vị trí</th>
                            {isRental && showFinancials && (
                                <>
                                    <th className="p-3 text-right w-28">Phân loại giá</th>
                                    <th className="p-3 text-right min-w-[120px]">Giảm giá</th>
                                    <th className="p-3 text-right w-28">Thành tiền</th>
                                </>
                            )}
                            {!readOnly && isRental && <th className="p-3 text-center w-10"></th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {groupedItems.map((item, index) => {
                            const masterItem = getItemDetails(item.inventoryItemId);
                            const imageUrl = masterItem?.imageUrl || 'https://via.placeholder.com/100?text=IMG';
                            const quantity = item.totalQuantity; // Use grouped quantity

                            // --- SMART PRICE LOGIC ---
                            let displayPriceLabel = '';
                            let displayPriceValue = 0; // Base value for calculation
                            let priceType: 'included' | 'extra' | 'upgrade' = 'included';

                            // Use the PINNED rentalPrice if available, otherwise fallback to master
                            const basePrice = item.rentalPrice || masterItem?.rentalPrice || 0;

                            if (smartPriceDisplay && showFinancials) {
                                if (item.source === 'extraRentals') {
                                    // Case 1: Extra Rental
                                    priceType = 'extra';
                                    displayPriceValue = basePrice;
                                    displayPriceLabel = `${displayPriceValue.toLocaleString('vi-VN')} đ`;
                                } else if (item.source === 'bride' && maxBrideDressValue > 0 && basePrice > maxBrideDressValue) {
                                    // Case 2: Upgrade Wedding Dress
                                    priceType = 'upgrade';
                                    displayPriceValue = basePrice - maxBrideDressValue;
                                    displayPriceLabel = `+ ${displayPriceValue.toLocaleString('vi-VN')} đ`; // Just show amount
                                } else {
                                    // Case 3: Standard Included
                                    priceType = 'included';
                                    displayPriceValue = 0;
                                    displayPriceLabel = 'Trong gói';
                                }
                            } else {
                                // Default behavior (if smart display off, treat as normal rental line)
                                displayPriceValue = basePrice;
                                displayPriceLabel = displayPriceValue.toLocaleString('vi-VN');
                                priceType = 'extra';
                            }

                            // Calculate Subtotal & Discount
                            const subTotal = displayPriceValue * quantity;

                            let discountAmount = 0;
                            let discountHint = '';

                            if (item.discountValue && priceType !== 'included' && showFinancials) {
                                if (item.discountType === 'percent') {
                                    const totalDiscountVal = (subTotal * item.discountValue) / 100;
                                    discountAmount = totalDiscountVal;
                                    discountHint = `- ${Math.round(totalDiscountVal).toLocaleString('vi-VN')} đ`;
                                } else {
                                    // Discount value is per item usually in this context, but UI is grouped.
                                    // If discountValue is PER ITEM:
                                    discountAmount = item.discountValue * quantity;
                                    // If discountValue is TOTAL for the line, we'd handle differently. 
                                    // Standard assumption: discount applied per unit in inventory logic.
                                }
                            }

                            const finalTotal = Math.max(0, subTotal - discountAmount);
                            const locationDisplay = item.locations.join(', ');

                            return (
                                <tr key={`${item.inventoryItemId}-${item.size}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                    <td className="p-3 align-top">
                                        <div className="flex gap-3">
                                            <div className="h-12 w-12 flex-shrink-0 rounded-md overflow-hidden border border-gray-200 bg-gray-100">
                                                <img src={imageUrl} alt={item.name} className="h-full w-full object-cover" />
                                            </div>
                                            <div className="flex-grow min-w-0 flex flex-col justify-center">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-bold text-sm text-app-primary truncate" title={item.name}>{item.name}</p>
                                                    <span className="text-[10px] font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200 whitespace-nowrap" title="Mã sản phẩm">
                                                        {masterItem?.groupSku || item.inventoryItemId}
                                                    </span>
                                                </div>

                                                {/* Accessories Section */}
                                                {(item.aggregatedAccessories.length > 0 || !readOnly) && (
                                                    <div className="mt-1 flex flex-wrap gap-1 items-center">
                                                        {item.aggregatedAccessories.length > 0 && (
                                                            <div className="flex flex-wrap gap-1">
                                                                {item.aggregatedAccessories.map((acc, i) => (
                                                                    <span key={i} className="text-[10px] bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                                        <SparklesIcon className="h-2 w-2" />
                                                                        {acc.quantity > 1 ? `${acc.quantity}x ` : ''}{acc.name}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                        {!readOnly && onManageAccessories && (
                                                            <button
                                                                type="button"
                                                                onClick={(e) => { e.stopPropagation(); onManageAccessories(item.componentIds); }}
                                                                className="text-[10px] text-purple-600 hover:text-purple-800 hover:bg-purple-50 px-1.5 py-0.5 rounded font-medium transition-colors"
                                                            >
                                                                + Phụ kiện
                                                            </button>
                                                        )}
                                                    </div>
                                                )}

                                                <div className="mt-1">
                                                    {!readOnly && isRental ? (
                                                        <NoteEditor
                                                            note={item.groupNote}
                                                            onChange={(val) => handleBatchUpdate(item, { groupNote: val })}
                                                            placeholder="Thêm ghi chú..."
                                                            className="w-full"
                                                        />
                                                    ) : (
                                                        item.groupNote && <p className="text-xs italic text-gray-500 bg-gray-100 p-1 rounded px-2 inline-block">{item.groupNote}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-3 text-center align-middle font-medium bg-gray-50/50">{item.size || 'FS'}</td>
                                    <td className="p-3 text-center align-middle font-bold text-sm">{quantity}</td>

                                    <td className="p-3 text-center align-middle">
                                        {locationDisplay !== '---' ? (
                                            <div className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded border border-gray-300 dark:border-gray-600 font-mono font-bold text-[10px] whitespace-nowrap">
                                                <ArchiveBoxIcon className="h-3 w-3 text-gray-500" />
                                                {locationDisplay}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-400">--</span>
                                        )}
                                    </td>

                                    {isRental && showFinancials && (
                                        <>
                                            <td className="p-3 text-right align-middle font-mono text-xs">
                                                {priceType === 'included' ? (
                                                    <span className="text-[10px] text-green-700 bg-green-100 border border-green-200 px-2 py-1 rounded font-bold">Trong gói</span>
                                                ) : priceType === 'upgrade' ? (
                                                    <span className="text-orange-600 font-bold block">{displayPriceLabel}<br /><span className="text-[9px] text-gray-400 font-normal">(Nâng cấp)</span></span>
                                                ) : (
                                                    <span className="text-blue-600 font-bold block">{displayPriceLabel}<br /><span className="text-[9px] text-gray-400 font-normal">(Thuê thêm)</span></span>
                                                )}
                                            </td>
                                            <td className="p-3 text-right align-middle">
                                                {priceType === 'included' ? (
                                                    <span className="text-gray-300 text-xs">-</span>
                                                ) : (
                                                    !readOnly ? (
                                                        <div className="flex flex-col items-end w-full">
                                                            <div className={`flex items-center gap-1 w-full justify-end ${controlHeightClass}`}>
                                                                <div className="w-[50px] flex-shrink-0 h-full">
                                                                    <select
                                                                        value={item.discountType || 'amount'}
                                                                        onChange={(e) => handleBatchUpdate(item, { discountType: e.target.value as 'amount' | 'percent' })}
                                                                        className={`${inputBaseClass} !px-0.5 text-center bg-gray-50 h-full`}
                                                                    >
                                                                        <option value="amount">VNĐ</option>
                                                                        <option value="percent">%</option>
                                                                    </select>
                                                                </div>
                                                                <div className="w-[80px] flex-shrink-0 h-full">
                                                                    {item.discountType === 'percent' ? (
                                                                        <input
                                                                            type="number"
                                                                            value={item.discountValue || ''}
                                                                            onChange={(e) => handleBatchUpdate(item, { discountValue: Number(e.target.value) })}
                                                                            className={`${inputBaseClass} text-right h-full`}
                                                                            placeholder="0"
                                                                            min="0"
                                                                            max="100"
                                                                        />
                                                                    ) : (
                                                                        <CurrencyInput
                                                                            value={String(item.discountValue || 0)}
                                                                            onChange={(val) => handleBatchUpdate(item, { discountValue: Number(val) })}
                                                                            className={`${inputBaseClass} text-right h-full`}
                                                                            placeholder="0"
                                                                        />
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {item.discountType === 'percent' && item.discountValue ? (
                                                                <span className="text-[10px] text-gray-400 font-mono mt-0.5 block h-3">{discountHint}</span>
                                                            ) : (
                                                                <span className="h-3.5 block"></span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-red-500 font-medium text-sm">
                                                            {item.discountValue ? `- ${discountAmount.toLocaleString('vi-VN')}` : '0'}
                                                        </span>
                                                    )
                                                )}
                                            </td>
                                            <td className="p-3 text-right align-middle font-bold font-mono text-green-600 text-sm">
                                                {priceType === 'included' ? '-' : finalTotal.toLocaleString('vi-VN')}
                                            </td>
                                        </>
                                    )}

                                    {!readOnly && isRental && (
                                        <td className="p-3 text-center align-middle">
                                            {enableQRActions ? (
                                                <div className="flex gap-1 justify-center">
                                                    {/* Cancel Button */}
                                                    <button
                                                        onClick={() => handleCancel(item)}
                                                        className="px-2 py-1 text-[10px] font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 rounded transition-colors"
                                                        title="Hủy chọn sản phẩm này"
                                                    >
                                                        Hủy
                                                    </button>

                                                    {/* Replace Button */}
                                                    <button
                                                        onClick={() => handleReplace(item)}
                                                        className="px-2 py-1 text-[10px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors"
                                                        title="Thay thế bằng sản phẩm khác"
                                                    >
                                                        Đổi
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleBatchRemove(item)}
                                                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                                                    title="Xóa nhóm sản phẩm này"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                    {!readOnly && isRental && onAddMore && (
                        <tfoot>
                            <tr>
                                <td colSpan={isRental && showFinancials ? 8 : 4} className="p-2 bg-gray-50 border-t border-app">
                                    <button
                                        type="button"
                                        onClick={onAddMore}
                                        className="w-full py-2 flex items-center justify-center gap-2 text-sm font-semibold text-[var(--color-accent-600)] hover:text-[var(--color-accent-700)] hover:bg-white border border-dashed border-[var(--color-accent-300)] rounded-md transition-all"
                                    >
                                        <PlusCircleIcon className="h-5 w-5" />
                                        Chọn thêm sản phẩm khác
                                    </button>
                                </td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
        </div>
    );
};
