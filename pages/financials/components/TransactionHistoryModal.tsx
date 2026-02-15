
import React, { useMemo, useState } from 'react';
import { CashFlowItem } from '../hooks/useCashFlow';
import { Contract, Expense, PaymentHistoryEntry, Staff, PrintPayment, PurchaseOrder } from '../../../types';
import { CameraIcon, UserGroupIcon, ClockIcon, CheckBadgeIcon } from '../../contracts/components/shared/Icons';
import { useContracts } from '../../../contexts/AppContext';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox'; // IMPORT LIGHTBOX

interface TransactionHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: CashFlowItem;
    contracts: Contract[];
    expenses: Expense[];
    staffList: Staff[];
    purchaseOrders?: PurchaseOrder[]; // Add PO list
}

interface TransactionDetail {
    id: string;
    date: string;
    amount: number;
    payerName: string;
    method: string;
    notes?: string;
    proofUrl?: string;
    isIncome: boolean;
    category?: string; // Added for context
}

const TransactionHistoryModal: React.FC<TransactionHistoryModalProps> = ({ isOpen, onClose, item, contracts, expenses, staffList, purchaseOrders = [] }) => {
    const { printPayments } = useContracts();

    // Lightbox State
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [lightboxTitle, setLightboxTitle] = useState<string>('');

    if (!isOpen) return null;

    const staffMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);

    const transactions: TransactionDetail[] = useMemo(() => {
        const list: TransactionDetail[] = [];

        // 1. CONTRACTS (Income) - Tiền vào
        if (item.category === 'Hợp đồng' || item.category === 'Doanh thu Hợp đồng' || (item.type === 'income' && item.sourceRefId)) {
            const contract = contracts.find(c => c.id === item.sourceRefId);
            if (contract) {
                contract.paymentHistory.forEach(p => {
                    list.push({
                        id: p.id,
                        date: p.date,
                        amount: p.amount,
                        payerName: staffMap.get(p.recipientId || 0) || 'Người nhận (Ẩn)',
                        method: p.method,
                        notes: p.notes,
                        proofUrl: p.proofImageUrl,
                        isIncome: true,
                        category: 'Thanh toán HĐ'
                    });
                });
            }
        }

        // 2. EXPENSES (Concept Shoot, PO, Manual, etc.)
        else {
            // Find all relevant expenses.
            // Strategy: Look for direct ID match, SourceRefId match, or PO ID pattern.

            let linkedExpenses: Expense[] = [];

            if (item.category === 'Chụp mẫu & Concept' && item.sourceRefId) {
                linkedExpenses = expenses.filter(e => e.sourceId === item.sourceRefId && e.sourceType === 'ConceptShoot');
            }
            // FIX: Improved PO Expense Detection
            else if (((item.category === 'Chi Mua hàng (PO)' || item.category === 'Nhập hàng (PO)') || (item.sourceRefId && item.sourceRefId.startsWith('PO-'))) && item.sourceRefId) {
                const poId = item.sourceRefId.trim();
                // Include expenses linked to PO via sourceId OR if description contains PO ID (Legacy fallback)
                linkedExpenses = expenses.filter(e => {
                    const matchId = e.sourceId === poId;
                    const matchDesc = e.description && e.description.includes(poId);
                    const matchType = e.sourceType === 'PurchaseOrder' && e.sourceId === poId;
                    return matchId || matchDesc || matchType;
                });

                // Also check PO direct payments (deposit) if not in expenses yet (legacy/mixed mode)
                const po = purchaseOrders.find(o => o.id === poId);
                if (po) {
                    // 1. Check Deposit
                    if (po.deposit > 0) {
                        // Check if this deposit is already in expenses
                        const hasDepositExpense = linkedExpenses.some(e => Math.abs(e.amount - po.deposit) < 100 || (e.payments && e.payments.some(p => Math.abs(p.amount - po.deposit) < 100)));
                        if (!hasDepositExpense) {
                            list.push({
                                id: `po-dep-${po.id}`,
                                date: po.orderDate,
                                amount: po.deposit,
                                payerName: staffMap.get(po.buyerId) || 'Người đặt',
                                method: 'Chuyển khoản (Cọc)',
                                notes: 'Đặt cọc đơn hàng (Ghi nhận từ PO)',
                                proofUrl: po.depositProofUrl,
                                isIncome: false,
                                category: 'Cọc PO (Gốc)'
                            });
                        }
                    }

                    // 2. Check Final Payment
                    if ((po.finalPayment || 0) > 0) {
                        // Check if final payment is in expenses (look for amount match approx)
                        const finalAmt = po.finalPayment!;
                        // Filter out the deposit expense if we found one, to avoid confusion? No, just check if ANY expense matches this amounts.
                        // But if Deposit = 1M, Final = 1M. We have 2 payments of 1M.
                        // We need a way to distinct them.
                        // Simple heuristic: Count how many 1M expenses we have vs how many we expect.
                        // For safety, just checking existence is better than showing nothing.
                        // But if we have 1 expense of 1M, is it deposit or final?
                        // If we already matched it to deposit, we shouldn't match it to final?
                        // This is getting complex for a fallback.
                        // Simplified: If linkedExpenses sum < (deposit + final), we are missing something.

                        const totalExpenseValue = linkedExpenses.reduce((sum, e) => sum + e.amount, 0);
                        const poTotalPaid = po.deposit + finalAmt;

                        if (totalExpenseValue < poTotalPaid - 1000) { // Allow small diff
                            // We are missing money. Is it the final payment?
                            // If we displayed the deposit (manually or via expense), and total is still low.
                            // Let's just add the Final Payment entry if manual expense sum is small.

                            // Better Logic:
                            // If NO expense closely matches the final payment amount (and isn't the deposit expense), add it.
                            const hasFinalExpense = linkedExpenses.some(e => Math.abs(e.amount - finalAmt) < 100 || (e.payments && e.payments.some(p => Math.abs(p.amount - finalAmt) < 100)));

                            if (!hasFinalExpense || (po.deposit === finalAmt && linkedExpenses.length < 2)) {
                                // Add Final Payment Fallback
                                list.push({
                                    id: `po-final-${po.id}`,
                                    date: po.receiptDate || po.updatedAt || new Date().toISOString(),
                                    amount: finalAmt,
                                    payerName: staffMap.get(po.buyerId) || 'Người nhận',
                                    method: 'Chuyển khoản',
                                    notes: 'Thanh toán hoàn tất (Ghi nhận từ PO)',
                                    proofUrl: undefined, // Final payment on PO doesn't verify proofUrl field, usually in packageImageUrl or separate.
                                    isIncome: false,
                                    category: 'Thanh toán PO (Gốc)'
                                });
                            }
                        }
                    }
                }
            } else if (item.category === 'Chi phí In ấn' && item.sourceRefId) {
                // Print Payments
                const relatedPayments = printPayments.filter(p => p.paidForContractIds.includes(item.sourceRefId!));
                relatedPayments.forEach(p => {
                    list.push({
                        id: p.id,
                        date: p.date,
                        amount: p.amount,
                        payerName: staffMap.get(p.payerId || 0) || 'Hệ thống/Không rõ',
                        method: p.method || 'Tiền mặt',
                        notes: p.notes || 'Thanh toán in ấn',
                        proofUrl: p.proofImageUrl,
                        isIncome: false,
                        category: 'Thanh toán In'
                    });
                });
                // Also check expenses for legacy print records
                linkedExpenses = expenses.filter(e => e.category === 'In ấn' && e.contractId === item.sourceRefId);
            } else if (item.category === 'Quỹ Lương' && item.sourceRefId) {
                // --- FIX: SALARY GROUP AGGREGATION LOGIC ---
                // sourceRefId format: salary-group-{YYYY-MM}
                // Individual expense sourceId format: salary-{staffId}-{YYYY-MM}
                const monthKey = item.sourceRefId.replace('salary-group-', ''); // Extract 2025-11

                linkedExpenses = expenses.filter(e => {
                    // Check if it's a salary expense
                    if (e.category !== 'Lương') return false;
                    // Check if it belongs to the correct month
                    // Check both structured sourceId and legacy description match
                    const isMatchSource = e.sourceId && e.sourceId.endsWith(monthKey);
                    const isMatchDesc = !e.sourceId && e.description.includes(monthKey);

                    return isMatchSource || isMatchDesc;
                });
            } else if (item.sourceRefId) {
                // Generic manual expenses or other types linked by sourceRefId
                linkedExpenses = expenses.filter(e => e.id === item.sourceRefId || e.sourceId === item.sourceRefId);
            } else {
                // Direct expense item (from calendar click where item.id is expense.id)
                const exp = expenses.find(e => e.id === item.id);
                if (exp) linkedExpenses = [exp];
            }

            // Process linked expenses to extract payments
            linkedExpenses.forEach(e => {
                if (e.payments && e.payments.length > 0) {
                    e.payments.forEach(p => {
                        list.push({
                            id: p.id,
                            date: p.date,
                            amount: p.amount,
                            payerName: staffMap.get(p.payerId || e.payerId) || 'Không rõ',
                            method: p.method || 'Tiền mặt',
                            notes: p.notes || e.description,
                            proofUrl: p.proofImageUrl, // CRITICAL: Ensure this is mapped
                            isIncome: false,
                            category: e.category
                        });
                    });
                } else if (e.paidAmount > 0 || e.status === 'Đã thanh toán') {
                    // Legacy structure support
                    list.push({
                        id: e.id,
                        date: e.date,
                        amount: e.paidAmount || e.amount,
                        payerName: staffMap.get(e.payerId) || 'Không rõ',
                        method: 'Tiền mặt',
                        notes: e.description,
                        proofUrl: undefined, // Legacy often missed proof on parent object
                        isIncome: false,
                        category: e.category
                    });
                }
            });
        }

        // Filter duplicates and sort
        const uniqueList = Array.from(new Map(list.map(obj => [obj.id, obj])).values());
        return uniqueList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    }, [item, contracts, expenses, printPayments, staffMap, purchaseOrders]);

    // Handler to open lightbox
    const openLightbox = (url: string, title: string) => {
        setLightboxImage(url);
        setLightboxTitle(title);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            {/* LIGHTBOX */}
            {lightboxImage && (
                <ImageDetailLightbox
                    isOpen={!!lightboxImage}
                    onClose={() => setLightboxImage(null)}
                    imageUrl={lightboxImage}
                    title={lightboxTitle}
                    subtitle={`Chi tiết chứng từ`}
                    details={[]}
                />
            )}

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-3xl h-[85vh] flex flex-col overflow-hidden animate-fade-in-up" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <ClockIcon className="h-6 w-6 text-blue-600" />
                            Lịch sử Giao dịch (Thực tế)
                        </h3>
                        <p className="text-sm text-gray-500 mt-1 max-w-md truncate">{item.description}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-3xl font-light">&times;</button>
                </div>

                <div className="flex-grow overflow-y-auto p-4 bg-gray-100 dark:bg-gray-900/50">
                    {transactions.length > 0 ? (
                        <div className="space-y-4">
                            {transactions.map((trans, idx) => (
                                <div key={trans.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 relative overflow-hidden">
                                    {/* Decoration Bar */}
                                    <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${trans.isIncome ? 'bg-green-500' : 'bg-red-500'}`}></div>

                                    <div className="pl-4 flex flex-col md:flex-row gap-4">
                                        {/* Info Column */}
                                        <div className="flex-grow space-y-2">
                                            <div className="flex justify-between items-start">
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-xs font-bold px-2 py-0.5 rounded text-white ${trans.isIncome ? 'bg-green-600' : 'bg-red-600'}`}>
                                                        {trans.isIncome ? 'THU' : 'CHI'}
                                                    </span>
                                                    <span className="text-sm text-gray-500 font-medium">{new Date(trans.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <UserGroupIcon className="h-4 w-4 text-gray-400" />
                                                <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">{trans.payerName}</span>
                                                <span className="text-xs text-gray-400">•</span>
                                                <span className="text-xs text-gray-500">{trans.method}</span>
                                            </div>

                                            <p className="text-sm text-gray-600 dark:text-gray-400 italic bg-gray-50 dark:bg-gray-700/50 p-2 rounded border border-gray-100 dark:border-gray-600">
                                                "{trans.notes || 'Không có ghi chú'}"
                                            </p>
                                        </div>

                                        {/* Amount & Proof Column */}
                                        <div className="flex flex-col items-end justify-between min-w-[140px]">
                                            <span className={`text-2xl font-mono font-bold ${trans.isIncome ? 'text-green-600' : 'text-red-600'}`}>
                                                {trans.isIncome ? '+' : '-'}{trans.amount.toLocaleString('vi-VN')}
                                            </span>

                                            {trans.proofUrl ? (
                                                <button
                                                    onClick={() => openLightbox(trans.proofUrl!, `Chứng từ - ${trans.isIncome ? 'Thu' : 'Chi'}`)}
                                                    className="mt-3 text-xs flex items-center gap-1.5 text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-full border border-blue-100 hover:bg-blue-100 transition-colors group cursor-pointer"
                                                    title="Bấm để xem ảnh gốc"
                                                >
                                                    <CameraIcon className="h-4 w-4" />
                                                    <span className="font-bold">Xem chứng từ</span>
                                                </button>
                                            ) : (
                                                <span className="mt-3 text-xs text-gray-400 italic flex items-center gap-1 border border-dashed border-gray-300 px-2 py-1 rounded">
                                                    Không có ảnh
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <ClockIcon className="h-12 w-12 mb-3 opacity-20" />
                            <p className="text-sm italic">Chưa có giao dịch thực tế nào được ghi nhận.</p>
                            <p className="text-xs mt-1">Các khoản dự kiến chưa thanh toán sẽ không hiển thị ở đây.</p>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex justify-between items-center">
                    <div className="text-xs text-gray-500">
                        Tổng giao dịch: <strong>{transactions.length}</strong>
                    </div>
                    <div className="text-right">
                        <span className="text-sm text-gray-500 mr-2">Tổng giá trị:</span>
                        <span className={`text-xl font-bold ${item.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                            {transactions.reduce((sum, t) => sum + t.amount, 0).toLocaleString('vi-VN')} đ
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TransactionHistoryModal;
