
import React, { useState, useMemo } from 'react';
import { Contract, SelectedContractItem, ComboPackage } from '../../../../types';
import { ArrowPathIcon, TrashIcon, CalendarDaysIcon, CheckBadgeIcon, ExclamationTriangleIcon, ChevronUpIcon, ChevronDownIcon, CopyIcon, CheckIcon, LinkIcon, BanknotesIcon, ClockIcon } from '../shared/Icons';
import CustomerSupportMessages from '../CustomerSupportMessages';
import { useAuth } from '../../../../contexts/AuthContext';
import { useSettingsContext } from '../../../../contexts/SettingsContext';

interface ContractSidebarProps {
    contract: Contract;
    showFinancials: boolean;
    canManageContract: boolean;
    canCancelContract: boolean;
    canRestoreContract: boolean;
    canDeleteContract: boolean;
    isCancelled: boolean;
    mainPackageItem?: SelectedContractItem;
    showTracker: boolean;
    scheduleWithStatus: any[];
    onPaymentClick: () => void;
    onPaymentClickWithAmount?: (amount: number, note: string) => void; // NEW: Click on schedule item
    onCompleteClick: () => void;
    onCancelClick: () => void;
    onRestoreClick: () => void;
    onDeleteClick: () => void;
    onUpdateDrive?: () => void; // New prop
    onCreateInvoice?: () => void;
    activeFocusField?: string | null;
}

const ZaloInfoCard: React.FC<{ contract: Contract }> = ({ contract }) => {
    const [copied, setCopied] = useState(false);

    const handleCopyZaloName = () => {
        if (contract.zaloGroup?.name) {
            navigator.clipboard.writeText(contract.zaloGroup.name);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md border border-blue-100 dark:border-blue-800 flex flex-col">
            <div className="flex items-start justify-between">
                <div className="mr-2 w-full">
                    <p className="text-xs text-blue-500 font-bold uppercase mb-1">Nhóm Zalo CSKH</p>
                    <p className="font-semibold text-blue-700 dark:text-blue-300 text-sm truncate" title={contract.zaloGroup?.name || 'Chưa đặt tên nhóm'}>
                        {contract.zaloGroup?.name || 'Chưa đặt tên nhóm'}
                    </p>
                </div>
                <button onClick={handleCopyZaloName} className="p-1.5 bg-white dark:bg-gray-800 rounded-md border border-blue-200 hover:bg-blue-50 text-blue-600 shrink-0" title="Copy tên nhóm">
                    {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                </button>
            </div>
            <div className="mt-2 pt-2 border-t border-blue-200 dark:border-blue-700 flex items-center gap-2">
                {contract.zaloGroup?.link ? (
                    <a
                        href={contract.zaloGroup.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 text-xs text-blue-600 hover:underline break-all font-medium"
                    >
                        <LinkIcon className="h-3 w-3" />
                        Mở nhóm Zalo
                    </a>
                ) : (
                    <div className="flex items-center gap-2 text-xs text-gray-400 italic w-full">
                        <LinkIcon className="h-3 w-3" />
                        <span>Chưa có link</span>
                    </div>
                )}
            </div>
        </div>
    );
};

const ContractSidebar: React.FC<ContractSidebarProps> = ({
    contract, showFinancials, canManageContract, canCancelContract, canRestoreContract, canDeleteContract,
    isCancelled, mainPackageItem, showTracker, scheduleWithStatus,
    onPaymentClick, onPaymentClickWithAmount, onCompleteClick, onCancelClick, onRestoreClick, onDeleteClick, onUpdateDrive, onCreateInvoice, activeFocusField
}) => {
    const { user } = useAuth();
    const { studioInfo } = useSettingsContext();
    const [showTransactionHistory, setShowTransactionHistory] = useState(false);
    const totalPaid = contract.paymentHistory.reduce((s, p) => s + p.amount, 0);

    // Check if this contract already has an invoice
    const existingInvoice = useMemo(() => {
        try {
            const saved = localStorage.getItem('studio_invoices');
            if (!saved) return null;
            const invoices = JSON.parse(saved) as any[];
            return invoices.find((inv: any) => inv.contractId === contract.id) || null;
        } catch { return null; }
    }, [contract.id, contract.paymentHistory]);

    const handleCreateInvoice = () => {
        if (existingInvoice) {
            alert(`Hợp đồng này đã được xuất hóa đơn: ${existingInvoice.number}`);
            return;
        }
        if (totalPaid <= 0) {
            alert('Hợp đồng chưa có thanh toán nào. Vui lòng thu tiền trước khi xuất hóa đơn.');
            return;
        }
        // Create invoice using same logic as TaxDeclaration
        const today = new Date();
        const invoiceMonth = today.getMonth();
        const invoiceYear = today.getFullYear();
        const prefix = `HD${String(invoiceYear).slice(-2)}${String(invoiceMonth + 1).padStart(2, '0')}`;

        let invoices: any[] = [];
        try {
            const saved = localStorage.getItem('studio_invoices');
            if (saved) invoices = JSON.parse(saved);
        } catch { invoices = []; }

        const existing = invoices.filter((inv: any) => inv.number?.startsWith(prefix));
        const nextSeq = existing.length + 1;
        const invoiceNumber = `${prefix}-${String(nextSeq).padStart(3, '0')}`;

        const vatRate = 5; // Default VAT rate for Studio services
        const preVat = Math.round(totalPaid / (1 + vatRate / 100));
        const vatAmount = totalPaid - preVat;
        const mainItem = contract.items?.[0];
        const pkgName = (mainItem?.item as any)?.name || 'Gói dịch vụ';

        const inv = {
            id: `inv_${Date.now()}`,
            number: invoiceNumber,
            date: today.toISOString().split('T')[0],
            contractId: contract.id,
            customerName: contract.customerInfo?.name || 'Khách lẻ',
            customerAddress: contract.customerInfo?.address || '',
            customerTaxId: '',
            description: `Dịch vụ chụp ảnh - HĐ SĐ.${contract.id}`,
            packageName: pkgName,
            quantity: 1,
            unitPrice: preVat,
            vatRate,
            vatAmount,
            totalAmount: totalPaid,
            status: 'issued',
        };

        invoices.push(inv);
        localStorage.setItem('studio_invoices', JSON.stringify(invoices));
        alert(`✅ Đã xuất hóa đơn ${invoiceNumber} thành công!\n\nHóa đơn đã được kê khai vào tab Kê khai Thuế.\n\n• Khách hàng: ${inv.customerName}\n• Trước thuế: ${preVat.toLocaleString('vi-VN')} đ\n• VAT (${vatRate}%): ${vatAmount.toLocaleString('vi-VN')} đ\n• Tổng: ${totalPaid.toLocaleString('vi-VN')} đ`);

        // Force re-render by calling onCreateInvoice callback if available
        if (onCreateInvoice) onCreateInvoice();
    };

    // Team-based visibility for CustomerSupportMessages
    // - Makeup: Hide completely (no messages)
    // - Photo: Show only "Gửi ảnh gốc" and "Gửi ảnh sửa" (filtered in component)
    // - Others: Show all messages
    const isMakeup = user?.team === 'Makeup';
    const isPhoto = user?.team === 'Photo';
    const showSupportMessages = !isMakeup; // Makeup sees nothing, Photo sees filtered, others see all


    return (
        <div className="w-full md:w-1/4 bg-white dark:bg-gray-900 border-l border-app p-4 flex flex-col gap-4 overflow-y-auto">

            {/* 1. Financials & Actions (MOVED TO TOP) */}
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                {/* Hide financials block if restricted */}
                {showFinancials ? (
                    <>
                        <h5 className="font-bold text-app-primary mb-3 text-lg">Tài chính & Thao tác</h5>
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-app-secondary">Tổng tiền:</span>
                                <span className="font-bold">{contract.finalAmount.toLocaleString('vi-VN')} đ</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-app-secondary">Đã trả:</span>
                                <span className="font-bold text-green-600">
                                    {totalPaid.toLocaleString('vi-VN')} đ
                                </span>
                            </div>
                            <div className="border-t border-gray-300 my-2"></div>
                            <div className="flex justify-between">
                                <span className="text-app-secondary">Còn lại:</span>
                                <span className="font-bold text-red-600">
                                    {(contract.finalAmount - totalPaid).toLocaleString('vi-VN')} đ
                                </span>
                            </div>
                        </div>

                        {/* Payment Button */}
                        {canManageContract && (
                            <button onClick={onPaymentClick} className="w-full mt-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-md font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2">
                                <BanknotesIcon className="h-4 w-4" /> Thanh toán ngay
                            </button>
                        )}

                        {/* Invoice Button */}
                        {canManageContract && (
                            existingInvoice ? (
                                <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-700 text-center">
                                    <p className="text-[10px] text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center gap-1">
                                        <CheckBadgeIcon className="h-4 w-4" /> Đã xuất HĐ: {existingInvoice.number}
                                    </p>
                                    <p className="text-[9px] text-blue-500 mt-0.5">
                                        {new Date(existingInvoice.date).toLocaleDateString('vi-VN')} • {existingInvoice.totalAmount?.toLocaleString('vi-VN')} đ
                                    </p>
                                </div>
                            ) : totalPaid > 0 ? (
                                <button
                                    onClick={handleCreateInvoice}
                                    className="w-full mt-2 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 rounded-md font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
                                >
                                    🧾 Xuất Hóa Đơn
                                </button>
                            ) : null
                        )}
                    </>
                ) : (
                    <h5 className="font-bold text-app-primary mb-3">Thao tác Hợp đồng</h5>
                )}

                {/* --- Actions (Below Payment or Standalone) --- */}
                <div className="mt-4 pt-4 border-t border-gray-300 dark:border-gray-600 space-y-2">
                    {canManageContract && contract.status !== 'Hoàn thành' && contract.status !== 'Đã hủy' && (
                        <button onClick={onCompleteClick} className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-bold text-sm shadow-sm transition-colors">
                            Hoàn thành Hợp đồng
                        </button>
                    )}

                    {canCancelContract && contract.status !== 'Đã hủy' && (
                        <button
                            onClick={onCancelClick}
                            className="w-full py-2 bg-white border border-red-500 text-red-600 hover:bg-red-50 rounded-md font-bold text-sm shadow-sm transition-colors"
                        >
                            Hủy Hợp đồng
                        </button>
                    )}

                    {canRestoreContract && isCancelled && (
                        <button
                            onClick={onRestoreClick}
                            className="w-full py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 animate-pulse"
                        >
                            <ArrowPathIcon className="h-4 w-4" />
                            Khôi phục Hợp đồng
                        </button>
                    )}

                    {/* DELETE CONTRACT BUTTON */}
                    {canDeleteContract && (
                        <button
                            onClick={onDeleteClick}
                            className="w-full py-2 mt-2 bg-red-600 hover:bg-red-700 text-white rounded-md font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
                            title="Xóa vĩnh viễn hợp đồng này và mọi dữ liệu liên quan"
                        >
                            <TrashIcon className="h-4 w-4" />
                            Xóa Vĩnh Viễn
                        </button>
                    )}

                    {/* UPDATE DRIVE BUTTON */}
                    {onUpdateDrive && (
                        <button
                            onClick={onUpdateDrive}
                            className="w-full py-2 mt-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 rounded-md font-bold text-sm shadow-sm transition-colors flex items-center justify-center gap-2"
                            title="Tải ảnh hợp đồng mới nhất lên Google Drive (Folder HD)"
                        >
                            <ArrowPathIcon className="h-4 w-4" />
                            Cập nhật File Drive
                        </button>
                    )}
                </div>
            </div>

            {/* 2. Payment Schedule (MOVED TO TOP - Below Financials) */}
            {showFinancials && scheduleWithStatus.length > 0 && (
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-gray-700 pb-2">
                        <div className="flex items-center gap-2">
                            <CalendarDaysIcon className="h-5 w-5 text-blue-600" />
                            <h5 className="font-bold text-app-primary text-sm uppercase">Tiến độ thanh toán</h5>
                        </div>
                        <span className="text-[10px] text-blue-500 bg-blue-50 px-2 py-1 rounded border border-blue-100 italic">Tự động phân bổ</span>
                    </div>

                    <div className="space-y-3">
                        {scheduleWithStatus.map((item, idx) => {
                            const percent = item.amount > 0 ? Math.min(100, (item.allocatedAmount / item.amount) * 100) : 0;
                            const remaining = item.amount - item.allocatedAmount;
                            const isClickable = canManageContract && !item.isPaid && remaining > 0;

                            const handleScheduleClick = () => {
                                if (isClickable && onPaymentClickWithAmount) {
                                    // Pass the remaining amount and a note for this schedule item
                                    const note = `${contract.id} TT ${item.name}`;
                                    onPaymentClickWithAmount(remaining, note);
                                }
                            };

                            return (
                                <div
                                    key={idx}
                                    className={`p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50/50 dark:bg-gray-900/20 transition-all ${isClickable ? 'cursor-pointer hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 hover:shadow-md' : ''}`}
                                    onClick={handleScheduleClick}
                                    title={isClickable ? `Bấm để thanh toán ${remaining.toLocaleString('vi-VN')}đ cho ${item.name}` : ''}
                                >
                                    {/* Header: Title & Status */}
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <span className="font-bold text-sm text-gray-800 dark:text-gray-200 block">{item.name}</span>
                                            <span className="text-xs text-gray-500">
                                                Hạn: {item.date ? new Date(item.date).toLocaleDateString('vi-VN') : (item.dateDescription || 'Chưa chốt')}
                                            </span>
                                        </div>
                                        {item.isPaid ? (
                                            <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded border border-green-200 flex items-center gap-1">
                                                <CheckBadgeIcon className="h-3 w-3" /> Đã xong
                                            </span>
                                        ) : item.isPartial ? (
                                            <span className="bg-yellow-100 text-yellow-700 text-[10px] font-bold px-2 py-1 rounded border border-yellow-200 flex items-center gap-1">
                                                <ClockIcon className="h-3 w-3" /> Đang trả
                                            </span>
                                        ) : (
                                            <span className="bg-gray-200 text-gray-600 text-[10px] font-bold px-2 py-1 rounded">
                                                Chưa trả
                                            </span>
                                        )}
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="mb-2">
                                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                                            <div
                                                className={`h-full transition-all duration-500 ${item.isPaid ? 'bg-green-500' : 'bg-blue-500'}`}
                                                style={{ width: `${percent}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Financials */}
                                    <div className="flex justify-between items-center text-xs">
                                        <div className="font-bold text-blue-600">
                                            Đã vào: {item.allocatedAmount.toLocaleString('vi-VN')} đ
                                        </div>
                                        <div className="text-gray-500">
                                            Mục tiêu: {item.amount.toLocaleString('vi-VN')} đ
                                        </div>
                                    </div>

                                    {/* Warning if missing - Now clickable hint */}
                                    {!item.isPaid && remaining > 0 && (
                                        <div className="mt-2 text-right">
                                            <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded border ${isClickable ? 'text-blue-600 bg-blue-50 border-blue-200 hover:bg-blue-100' : 'text-red-500 bg-red-50 border-red-100'}`}>
                                                <ExclamationTriangleIcon className="h-3 w-3" />
                                                {isClickable ? `Bấm để trả: ${remaining.toLocaleString('vi-VN')} đ` : `Thiếu: ${remaining.toLocaleString('vi-VN')} đ`}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Transaction Log Toggle */}
                    <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <button
                            onClick={() => setShowTransactionHistory(!showTransactionHistory)}
                            className="w-full py-1.5 text-[11px] font-bold text-gray-500 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors flex items-center justify-center gap-1"
                        >
                            {showTransactionHistory ? (
                                <><ChevronUpIcon className="h-3 w-3" /> Ẩn nhật ký ({contract.paymentHistory.length} lần)</>
                            ) : (
                                <><ChevronDownIcon className="h-3 w-3" /> Xem nhật ký giao dịch ({contract.paymentHistory.length} lần)</>
                            )}
                        </button>

                        {showTransactionHistory && (
                            <div className="mt-2 bg-gray-50 dark:bg-gray-900 rounded border border-gray-200 dark:border-gray-800 overflow-hidden">
                                <div className="max-h-40 overflow-y-auto custom-scrollbar">
                                    {[...contract.paymentHistory].reverse().map((p, i) => (
                                        <div key={p.id} className="flex justify-between items-start p-2 border-b border-gray-100 dark:border-gray-700 last:border-0 text-[10px]">
                                            <div>
                                                <div className="font-semibold text-gray-700 dark:text-gray-300">
                                                    {new Date(p.date).toLocaleDateString('vi-VN')}
                                                </div>
                                                <div className="text-gray-500">{p.method}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className={`font-mono font-bold ${p.amount < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                                    {p.amount > 0 ? '+' : ''}{p.amount.toLocaleString('vi-VN')}
                                                </div>
                                                {p.notes && <div className="text-gray-400 italic truncate max-w-[100px]">{p.notes}</div>}
                                            </div>
                                        </div>
                                    ))}
                                    {contract.paymentHistory.length === 0 && (
                                        <p className="text-center text-[10px] text-gray-400 italic p-2">Chưa có giao dịch.</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* 3. Status & Progress */}
            {showTracker && mainPackageItem?.productHandoverInfo?.productHandoverStatus && (
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                    <p className="text-xs font-bold text-blue-600 uppercase mb-1">Tiến độ sản phẩm</p>
                    <p className="text-sm font-semibold">{mainPackageItem.productHandoverInfo.productHandoverStatus}</p>
                </div>
            )}

            {/* 4. Zalo Info */}
            <ZaloInfoCard contract={contract} />

            {/* 5. Customer Support Messages - Hidden for Makeup, Filtered for Photo */}
            {showSupportMessages && (
                <div className="flex-grow">
                    <CustomerSupportMessages contract={contract} focusField={activeFocusField} isPhotoTeam={isPhoto} />
                </div>
            )}
        </div>
    );
};

export default ContractSidebar;
