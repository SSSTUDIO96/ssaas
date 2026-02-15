
import React, { useState, useMemo, useEffect } from 'react';
import { useContracts, useInventory, usePersonnel } from '../../../contexts/AppContext';
import { useFinancialContext } from '../../../contexts/FinancialContext';
import { BanknotesIcon, SearchIcon, UserGroupIcon, CameraIcon, QrCodeIcon, CreditCardIcon, TruckIcon } from '../../contracts/components/shared/Icons';
import { useAuth } from '../../../contexts/AuthContext';
import { formatContractDisplayId } from '../../../utils/textUtils';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';

interface ActualTransaction {
    id: string;
    date: string;
    amount: number;
    category: string;
    description: string;
    payerName: string;
    method: string;
    proofUrl?: string;
    sourceType: 'Expense' | 'Print' | 'Withdrawal' | 'PurchaseOrder' | 'ConceptShoot' | 'Salary' | 'FixedCost' | 'Manual';
    refId?: string; // Contract ID or PO ID if applicable
    isSystemGenerated?: boolean; // Flag to indicate auto-generated items
    parentTotal?: number; // Context for partial payments
    expenseId?: string; // Link to parent Expense for deletion
}

interface ActualExpenseListProps {
    onViewContract: (id: string) => void;
    onViewPO?: (id: string) => void; // Added Prop
    limitToMonth?: Date; // Optional prop to filter by specific month
}

const ActualExpenseList: React.FC<ActualExpenseListProps> = ({ onViewContract, onViewPO, limitToMonth }) => {
    const { expenses, printPayments, withdrawals, contracts } = useContracts();
    const { deleteExpense } = useFinancialContext(); // Get deleteExpense
    const { staffList } = usePersonnel();
    const { user, checkPermission } = useAuth();

    // Lightbox State
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [lightboxTitle, setLightboxTitle] = useState<string>('');

    // Permission check
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // Date Filters State
    const [dateFilterMode, setDateFilterMode] = useState<'month' | 'year' | 'range'>('month');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Other Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');

    // Initialize dates if limitToMonth is provided (Drill down from dashboard)
    useEffect(() => {
        if (limitToMonth) {
            setDateFilterMode('month');
            const monthStr = `${limitToMonth.getFullYear()}-${String(limitToMonth.getMonth() + 1).padStart(2, '0')}`;
            setSelectedMonth(monthStr);
        }
    }, [limitToMonth]);

    const staffMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);

    // Helper to resolve payer name safely
    const resolvePayerName = (id: number | undefined) => {
        if (!id) return 'Hệ thống'; // If 0 or undefined
        if (id === 999) return 'Admin';
        return staffMap.get(id) || 'Không rõ';
    };

    const getMethodIcon = (method: string) => {
        if (method.includes('QR')) return <QrCodeIcon className="h-3 w-3 text-blue-500" />;
        if (method.includes('Thường')) return <CreditCardIcon className="h-3 w-3 text-indigo-500" />;
        if (method.includes('Tiền mặt')) return <BanknotesIcon className="h-3 w-3 text-green-500" />;
        if (method.includes('Ship')) return <TruckIcon className="h-3 w-3 text-orange-500" />;
        return <BanknotesIcon className="h-3 w-3 text-gray-400" />;
    };

    const handleDeleteTransaction = (id: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa khoản chi này? Hành động này không thể hoàn tác.')) {
            deleteExpense(id);
        }
    };

    // 1. AGGREGATE ALL ACTUAL OUTFLOWS
    const allTransactions = useMemo(() => {
        const list: ActualTransaction[] = [];

        // A. From Expenses (Regular, Salary, Fixed, POs, ConceptShoots)
        expenses.forEach(e => {
            const isSystem = e.sourceType === 'Salary' || e.sourceType === 'FixedCost' || e.sourceType === 'PurchaseOrder' || e.sourceType === 'ConceptShoot';
            const refIdVal = e.sourceId || e.contractId; // Helper variable

            // Handle new structure with sub-payments (Prioritize this)
            if (e.payments && e.payments.length > 0) {
                e.payments.forEach(p => {
                    // PERMISSION FILTER
                    if (!isManager && user && p.payerId !== user.id) return;

                    list.push({
                        id: p.id,
                        date: p.date,
                        amount: p.amount,
                        category: e.category,
                        description: p.notes || e.description, // Specific payment note
                        payerName: resolvePayerName(p.payerId),
                        method: p.method || 'Tiền mặt',
                        proofUrl: p.proofImageUrl,
                        sourceType: e.sourceType as any,
                        refId: refIdVal,
                        isSystemGenerated: isSystem,
                        parentTotal: e.totalAmount,
                        expenseId: e.id
                    });
                });
            } else if (e.paidAmount > 0 || e.status === 'Đã thanh toán') {
                // Legacy support / Simple expenses without breakdown
                if (!isManager && user && e.payerId !== user.id) return;

                list.push({
                    id: e.id,
                    date: e.date,
                    amount: e.paidAmount || e.amount,
                    category: e.category,
                    description: e.description,
                    payerName: resolvePayerName(e.payerId),
                    method: 'Tiền mặt', // Default fallback
                    proofUrl: undefined,
                    sourceType: e.sourceType as any,
                    refId: refIdVal,
                    isSystemGenerated: isSystem,
                    parentTotal: e.totalAmount,
                    expenseId: e.id
                });
            }
        });

        // B. From Print Payments (Specific Print Debts)
        printPayments.forEach(p => {
            if (!isManager && user && p.payerId !== user.id) return;

            list.push({
                id: p.id,
                date: p.date,
                amount: p.amount,
                category: 'In ấn',
                description: p.notes || `Thanh toán in ấn`,
                payerName: resolvePayerName(p.payerId),
                method: p.method || 'Tiền mặt',
                proofUrl: p.proofImageUrl,
                sourceType: 'Print',
                refId: p.paidForContractIds.join(', '),
                isSystemGenerated: true
            });
        });

        // C. From Withdrawals (Owner Withdrawals)
        if (isManager) {
            withdrawals.forEach(w => {
                list.push({
                    id: w.id,
                    date: w.date,
                    amount: w.amount,
                    category: 'Rút lợi nhuận',
                    description: w.notes,
                    payerName: 'Chủ Studio',
                    method: 'Tiền mặt',
                    proofUrl: w.proofImageUrl,
                    sourceType: 'Withdrawal',
                    isSystemGenerated: false
                });
            });
        }

        return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [expenses, printPayments, withdrawals, staffMap, isManager, user]);

    // 2. FILTERING
    const filteredList = useMemo(() => {
        return allTransactions.filter(t => {
            // Search Filter
            const lowerSearchTerm = searchTerm.toLowerCase();
            const matchSearch = !searchTerm ||
                t.description.toLowerCase().includes(lowerSearchTerm) ||
                t.category.toLowerCase().includes(lowerSearchTerm) ||
                (t.refId && t.refId.toLowerCase().includes(lowerSearchTerm));

            // Date Filter
            let matchDate = true;
            const itemDate = new Date(t.date);
            itemDate.setHours(0, 0, 0, 0);

            if (dateFilterMode === 'month') {
                const [y, m] = selectedMonth.split('-').map(Number);
                matchDate = itemDate.getFullYear() === y && (itemDate.getMonth() + 1) === m;
            } else if (dateFilterMode === 'year') {
                const y = Number(selectedYear);
                matchDate = itemDate.getFullYear() === y;
            } else if (dateFilterMode === 'range') {
                if (startDate) {
                    const start = new Date(startDate);
                    start.setHours(0, 0, 0, 0);
                    matchDate = matchDate && itemDate >= start;
                }
                if (endDate) {
                    const end = new Date(endDate);
                    end.setHours(23, 59, 59, 999);
                    matchDate = matchDate && itemDate <= end;
                }
            }

            // Category Filter
            const matchCategory = filterCategory === 'all' || t.category === filterCategory;

            return matchSearch && matchDate && matchCategory;
        });
    }, [allTransactions, searchTerm, dateFilterMode, selectedMonth, selectedYear, startDate, endDate, filterCategory]);

    const totalSpent = filteredList.reduce((sum, t) => sum + t.amount, 0);

    // Unique categories for filter dropdown
    const uniqueCategories = useMemo(() => Array.from(new Set(allTransactions.map(t => t.category))), [allTransactions]);

    // Helper to get contract display name
    const getContractButtonLabel = (refId: string) => {
        const contract = contracts.find(c => c.id === refId);
        return formatContractDisplayId(contract, refId);
    };

    // Open Lightbox Handler
    const openLightbox = (imageUrl: string, title: string) => {
        setLightboxImage(imageUrl);
        setLightboxTitle(title);
    };

    return (
        <div className="space-y-4">
            {/* LIGHTBOX COMPONENT */}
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

            {/* Summary & Filters */}
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-app shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase">Tổng chi thực tế {isManager ? '' : '(Của bạn)'}</p>
                        <p className="text-2xl font-bold text-red-600">{totalSpent.toLocaleString('vi-VN')} đ</p>
                        <p className="text-[10px] text-gray-400 mt-1 italic">* Dựa trên các giao dịch thanh toán đã hoàn thành.</p>
                    </div>
                    <div className="flex flex-wrap gap-3 w-full md:w-auto items-center">
                        <div className="relative flex-grow md:flex-grow-0">
                            <input
                                type="text"
                                placeholder="Tìm nội dung, mã HĐ..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="pl-9 p-2.5 border rounded-md text-sm bg-app-bg w-full md:w-48"
                            />
                            <SearchIcon className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                        </div>

                        {/* Unified Date Filter Control */}
                        <div className="flex items-center bg-app-bg rounded-md border border-app p-1 shadow-sm">
                            <select value={dateFilterMode} onChange={e => setDateFilterMode(e.target.value as any)} className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer text-app-primary">
                                <option value="month">Theo Tháng</option>
                                <option value="year">Theo Năm</option>
                                <option value="range">Khoảng ngày</option>
                            </select>
                            <div className="w-px h-6 bg-gray-300 mx-2"></div>

                            {dateFilterMode === 'month' && (
                                <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary" />
                            )}

                            {dateFilterMode === 'year' && (
                                <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary">
                                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            )}

                            {dateFilterMode === 'range' && (
                                <div className="flex items-center gap-2 px-1">
                                    <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary w-28" />
                                    <span className="text-gray-400">➜</span>
                                    <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary w-28" />
                                </div>
                            )}
                        </div>

                        <select
                            value={filterCategory}
                            onChange={e => setFilterCategory(e.target.value)}
                            className="p-2.5 border rounded-md text-sm bg-app-bg min-w-[150px]"
                        >
                            <option value="all">Tất cả hạng mục</option>
                            {uniqueCategories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-app-card rounded-lg border border-app overflow-x-auto shadow-sm">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200 font-bold sticky top-0">
                        <tr>
                            <th className="px-4 py-3">Ngày Giao dịch</th>
                            <th className="px-4 py-3">Hạng mục</th>
                            <th className="px-4 py-3">Nội dung / Nguồn gốc</th>
                            <th className="px-4 py-3">Người chi</th>
                            <th className="px-4 py-3 text-right">Số tiền</th>
                            <th className="px-4 py-3 text-center">Hình thức</th>
                            <th className="px-4 py-3 text-center">Minh chứng</th>
                            <th className="px-4 py-3 text-center">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {filteredList.length > 0 ? (
                            filteredList.map((t) => (
                                <tr key={t.id} className="hover:bg-app-hover transition-colors">
                                    <td className="px-4 py-3 font-mono">{new Date(t.date).toLocaleDateString('vi-VN')}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${t.sourceType === 'Withdrawal' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                            t.sourceType === 'ConceptShoot' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                                t.sourceType === 'PurchaseOrder' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                                    t.sourceType === 'Salary' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                        'bg-gray-100 text-gray-700 border-gray-200'
                                            }`}>
                                            {t.category}
                                        </span>
                                        {t.isSystemGenerated && (
                                            <span className="ml-2 text-[9px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full border border-blue-200" title="Tự động tạo từ hệ thống">
                                                AUTO
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-app-primary text-xs">{t.description}</p>

                                        {/* Reference Links */}
                                        <div className="flex gap-2 mt-0.5">
                                            {t.refId && t.category === 'Hợp đồng' && (
                                                <button
                                                    onClick={() => onViewContract(t.refId!)}
                                                    className="text-[10px] text-blue-600 hover:underline cursor-pointer font-mono bg-blue-50 px-1 rounded border border-blue-100"
                                                >
                                                    HĐ: {getContractButtonLabel(t.refId)}
                                                </button>
                                            )}

                                            {t.refId && t.sourceType === 'PurchaseOrder' && onViewPO && (
                                                <button
                                                    onClick={() => onViewPO(t.refId!)}
                                                    className="text-[10px] text-orange-600 hover:underline cursor-pointer font-mono bg-orange-50 px-1 rounded border border-orange-100"
                                                >
                                                    PO: {t.refId}
                                                </button>
                                            )}

                                            {t.parentTotal && t.parentTotal > t.amount && (
                                                <span className="text-[9px] text-gray-400 italic">
                                                    (1 phần của khoản {t.parentTotal.toLocaleString()}đ)
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1">
                                            <UserGroupIcon className="h-3 w-3 text-gray-400" />
                                            <span>{t.payerName}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-red-600">
                                        {t.amount.toLocaleString('vi-VN')} đ
                                    </td>
                                    <td className="px-4 py-3 text-center text-xs">
                                        <div className="flex items-center justify-center gap-1" title={t.method}>
                                            {getMethodIcon(t.method)}
                                            <span className="truncate max-w-[80px]">{t.method}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        {t.proofUrl ? (
                                            <button
                                                onClick={() => openLightbox(t.proofUrl!, `Chứng từ - ${t.description}`)}
                                                className="inline-flex items-center gap-1 text-green-600 hover:text-green-800 bg-green-50 px-2 py-1 rounded border border-green-100 text-xs transition-colors hover:bg-green-100 font-bold"
                                            >
                                                <CameraIcon className="h-3 w-3" /> Xem ảnh
                                            </button>
                                        ) : <span className="text-red-300 text-[10px] border border-red-100 bg-red-50 px-1 rounded">Thiếu ảnh</span>}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={() => handleDeleteTransaction(t.expenseId || t.id)}
                                            className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded hover:bg-red-50"
                                            title="Xóa giao dịch"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                            </svg>
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={8} className="p-8 text-center text-gray-400 italic">
                                    {isManager ? 'Không tìm thấy giao dịch chi nào trong giai đoạn này.' : 'Bạn chưa tạo khoản chi nào trong giai đoạn này.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ActualExpenseList;
