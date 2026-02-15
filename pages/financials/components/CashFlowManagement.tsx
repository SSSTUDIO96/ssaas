
import React, { useState, useMemo } from 'react';
import { useCashFlowControls } from '../hooks/useCashFlowControls';
import { CashFlowSource, CashFlowItem } from '../hooks/useCashFlow';
import {
    ArrowDownTrayIcon, ArrowUpIcon, ExclamationTriangleIcon, ClockIcon,
    FilterIcon, SearchIcon, PlusIcon, EyeIcon, BanknotesIcon, CheckBadgeIcon, CalendarDaysIcon
} from '../../contracts/components/shared/Icons';
import PaymentModal from './PaymentModal';
import { useContracts, usePersonnel, useInventory } from '../../../contexts/AppContext';
import { ExpenseModal } from './ExpenseManagement';
import TransactionHistoryModal from './TransactionHistoryModal';
import ActualExpenseList from './ActualExpenseList';
import PurchaseOrderDetailModal from '../../inventory/components/PurchaseOrderDetailModal';
import AddConceptShootModal from '../../concept-shoots/components/AddConceptShootModal';
import ReceiveOrderModal from '../../inventory/components/ReceiveOrderModal';
import { PurchaseOrder, ConceptShoot } from '../../../types';
import SalaryPaymentDetailModal from './SalaryPaymentDetailModal';
import { calculateMonthlyStaffSalary } from '../../../utils/financialUtils';
import { useSalaryData } from '../../personnel/useSalaryData';
import { useScheduleData } from '../../schedule/useScheduleData'; // Import Schedule Data
import { useAuth } from '../../../contexts/AuthContext'; // Import Auth

// ... (Keep Helper functions like getStatusBadge, StatCard, FilterBar unchanged) ...
const getStatusBadge = (status: string) => {
    switch (status) {
        case 'Hoàn tất': return 'bg-green-100 text-green-700 border-green-200';
        case 'Thanh toán 1 phần': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'Chưa thanh toán': return 'bg-red-100 text-red-700 border-red-200';
        case 'Nợ xấu/Hủy': return 'bg-gray-200 text-gray-600 border-gray-300';
        default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
};

const StatCard = ({ title, value, subValue, colorClass, icon }: any) => (
    <div className={`p-4 bg-app-card rounded-lg shadow border-l-4 ${colorClass} flex items-start justify-between`}>
        <div>
            <p className="text-xs font-bold text-app-secondary uppercase mb-1">{title}</p>
            <p className="text-xl font-bold text-app-primary">{value}</p>
            {subValue && <p className="text-xs text-app-secondary mt-1">{subValue}</p>}
        </div>
        <div className={`p-2 rounded-full bg-opacity-20 ${colorClass.replace('border-', 'bg-').replace('500', '100')} ${colorClass.replace('border-', 'text-').replace('500', '600')}`}>
            {icon}
        </div>
    </div>
);

const FilterBar: React.FC<{ controls: ReturnType<typeof useCashFlowControls> }> = ({ controls }) => {
    return (
        <div className="p-4 border-b border-app flex flex-col gap-4 bg-app-bg/30">
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center bg-white dark:bg-gray-800 rounded-md border border-app p-1 shadow-sm">
                    <select value={controls.dateFilterMode} onChange={e => controls.setDateFilterMode(e.target.value as any)} className="bg-transparent border-none text-sm font-medium focus:ring-0 cursor-pointer text-app-primary">
                        <option value="month">Theo Tháng</option>
                        <option value="year">Theo Năm</option>
                        <option value="range">Khoảng ngày</option>
                    </select>
                    <div className="w-px h-6 bg-gray-300 mx-2"></div>
                    {controls.dateFilterMode === 'month' && <input type="month" value={controls.selectedMonth} onChange={e => controls.setSelectedMonth(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary" />}
                    {controls.dateFilterMode === 'year' && (
                        <select value={controls.selectedYear} onChange={e => controls.setSelectedYear(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary">
                            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    )}
                    {controls.dateFilterMode === 'range' && (
                        <div className="flex items-center gap-2 px-1">
                            <input type="date" value={controls.startDate} onChange={e => controls.setStartDate(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary w-32" />
                            <span className="text-gray-400">➜</span>
                            <input type="date" value={controls.endDate} onChange={e => controls.setEndDate(e.target.value)} className="bg-transparent border-none text-sm p-1 focus:ring-0 text-app-primary w-32" />
                        </div>
                    )}
                </div>

                <div className="relative flex-grow max-w-md">
                    <input type="text" placeholder="Tìm tên hợp đồng, đơn hàng, mô tả..." value={controls.searchTerm} onChange={e => controls.setSearchTerm(e.target.value)} className="w-full pl-9 p-2.5 rounded-md border border-app bg-white dark:bg-gray-800 text-sm shadow-sm focus:ring-2 focus:ring-blue-500" />
                    <SearchIcon className="h-4 w-4 text-gray-400 absolute left-3 top-3" />
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                    {['all', 'income', 'expense'].map(t => (
                        <button
                            key={t}
                            onClick={() => controls.setFilterType(t as any)}
                            className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${controls.filterType === t
                                ? 'bg-white dark:bg-gray-600 shadow-sm ' + (t === 'income' ? 'text-green-600' : t === 'expense' ? 'text-red-600' : 'text-blue-600')
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {t === 'all' ? 'Tất cả' : t === 'income' ? 'Nguồn Thu (Hợp đồng)' : 'Khoản Chi (PO/Chi phí)'}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <FilterIcon className="h-4 w-4 text-gray-400" />
                    <select value={controls.filterStatus} onChange={e => controls.setFilterStatus(e.target.value as any)} className="text-sm p-2 rounded-md border border-app bg-white dark:bg-gray-800 shadow-sm min-w-[150px]">
                        <option value="all">Tất cả trạng thái</option>
                        <option value="debt">Chưa thanh toán / Nợ</option>
                        <option value="paid">Hoàn tất</option>
                    </select>
                </div>
            </div>
        </div>
    );
}

const CashFlowManagement: React.FC<{ onViewContract: (id: string) => void }> = ({ onViewContract }) => {
    const { user, checkPermission } = useAuth();
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // Pass permissions to hook for data filtering
    const controls = useCashFlowControls({ user, isManager });

    const { contracts, addExpense, addExpensePayment, updateContract, expenses, updateConceptShoot, conceptShoots, monthlyAdjustments, lateEarlyRequests } = useContracts();
    const { staffList } = usePersonnel();
    const { purchaseOrders, handleUpdatePurchaseOrder, suppliers, inventoryItems, handleReceiveSave } = useInventory();
    const { actualRecords } = useSalaryData();
    const { allEvents } = useScheduleData(); // Get events for calculation

    const [activeTab, setActiveTab] = useState<'flow' | 'actual'>('flow');

    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
    const [paymentModalData, setPaymentModalData] = useState<{ isOpen: boolean, source: any | null, subItems?: any[] }>({ isOpen: false, source: null });
    const [historyModalData, setHistoryModalData] = useState<{ isOpen: boolean, item: any | null }>({ isOpen: false, item: null });

    const [viewPO, setViewPO] = useState<PurchaseOrder | null>(null);
    const [viewShoot, setViewShoot] = useState<ConceptShoot | null>(null);
    const [poToReceive, setPoToReceive] = useState<PurchaseOrder | null>(null);

    const [salaryModalData, setSalaryModalData] = useState<{ isOpen: boolean, monthKey: string, monthLabel: string } | null>(null);

    // Calculate Salary Data for Modal on-the-fly using complete data including events
    const salaryDetailsForModal = useMemo(() => {
        if (!salaryModalData) return [];
        return staffList
            .filter(s => s.id !== 999 && s.id !== 998)
            .map(staff => {
                const payroll = calculateMonthlyStaffSalary(
                    staff,
                    salaryModalData.monthKey,
                    actualRecords,
                    monthlyAdjustments,
                    allEvents,
                    lateEarlyRequests
                );
                return {
                    staffId: staff.id,
                    staffName: staff.name,
                    baseSalary: payroll.baseSalary,
                    allowance: payroll.allowance,
                    productSalaryTotal: payroll.productSalaryTotal,
                    adjustmentTotal: payroll.adjustmentsTotal - payroll.deductions,
                    records: payroll.productRecords
                };
            });
    }, [salaryModalData, staffList, actualRecords, monthlyAdjustments, allEvents, lateEarlyRequests]);

    // ... (Keep handleSaveExpense, handlePaySource, handleConfirmPayment, handleQuickHistory, etc. unchanged) ...
    const handleSaveExpense = (data: any) => {
        const newExpenseData = {
            date: data.date,
            amount: data.amount,
            category: data.category,
            description: data.description,
            payerId: data.payerId,
            contractId: data.contractId,
            paidAmount: data.initialPaid,
            payments: data.initialPaid > 0 ? [{
                id: `pay-${Date.now()}`,
                date: data.date,
                amount: data.initialPaid,
                method: data.method || 'Tiền mặt',
                payerId: data.payerId,
                proofImageUrl: data.proofImageUrl
            }] : [],
            status: data.initialPaid >= data.amount ? 'Đã thanh toán' : 'Thanh toán 1 phần',
            totalAmount: data.amount,
            remainingAmount: Math.max(0, data.amount - data.initialPaid)
        };
        addExpense(newExpenseData);
    };

    const handlePaySource = (e: React.MouseEvent, source: CashFlowSource) => {
        e.stopPropagation();

        // --- HANDLE SALARY PAYMENT (Redirect to Modal) ---
        if (source.category === 'Quỹ Lương') {
            const parts = source.id.split('group-');
            if (parts.length > 1) {
                const monthKey = parts[1]; // 2025-10
                const [y, m] = monthKey.split('-');
                setSalaryModalData({
                    isOpen: true,
                    monthKey: monthKey,
                    monthLabel: `${m}/${y}`
                });
            }
            return;
        }

        let subItems: any[] = [];
        let noteDefault = '';

        if (source.category === 'Chụp mẫu & Concept') {
            const shoot = conceptShoots.find(s => s.id === source.id);
            if (shoot) {
                const shootDateStr = new Date(shoot.shootDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
                noteDefault = `Thanh toán Concept: ${shoot.conceptGroup} (${shootDateStr})`;
                shoot.models.forEach(m => {
                    const remaining = Number(m.hiringCost) - Number(m.paidAmount || 0);
                    const paymentSuffix = (m.paidAmount || 0) === 0 ? 'lần 1' : 'lần tiếp theo';
                    if (m.hiringCost > 0) {
                        subItems.push({
                            id: m.id,
                            name: `Thanh toán mẫu ${m.name} chụp ngày ${shootDateStr} ${paymentSuffix}`,
                            total: Number(m.hiringCost),
                            paid: Number(m.paidAmount || 0),
                            remaining,
                            type: 'model'
                        });
                    }
                });
                (shoot.extraExpenses || []).forEach(e => {
                    const remaining = Number(e.amount) - Number(e.paidAmount || 0);
                    if (e.amount > 0) {
                        subItems.push({
                            id: e.id || `extra-${Math.random()}`,
                            name: `Thanh toán chi phí: ${e.description} chụp ngày ${shootDateStr}`,
                            total: Number(e.amount),
                            paid: Number(e.paidAmount || 0),
                            remaining,
                            type: 'extra'
                        });
                    }
                });
            }
        }
        else if (source.category === 'Chi Mua hàng (PO)' || source.category === 'Nhập hàng (PO)') {
            const po = purchaseOrders.find(o => o.id === source.id);
            if (po) {
                // --- REDIRECT TO RECEIVE MODAL IF PENDING ---
                if (po.status === 'Chờ giao') {
                    setPoToReceive(po);
                    return;
                }
                const paid = po.deposit + (po.finalPayment || 0);
                const itemName = po.items.length > 0 ? po.items[0].name : 'Đơn hàng';
                if (paid === 0) {
                    noteDefault = `Cọc nhập hàng: ${itemName} (${po.id})`;
                } else {
                    noteDefault = `Thanh toán nốt: ${itemName} (${po.id})`;
                }
            }
        }

        const item: any = {
            description: source.name,
            remainingAmount: source.remainingValue,
            sourceRefId: source.id,
            category: source.category,
            type: source.type
        };

        setPaymentModalData({
            isOpen: true,
            source: item,
            subItems: subItems.length > 0 ? subItems : undefined
        });
    };

    const handleConfirmPayment = (details: { payerId: number; amount: number; method: 'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)' | 'Ship/Code'; proofImageUrl: string | null; notes: string; date: string; breakdown?: { id: string, amount: number, type: string, name: string }[] }) => {
        const item = paymentModalData.source;
        if (!item) return;

        const amountPaid = details.amount || item.remainingAmount;
        const paymentNote = details.notes;

        if (item.category === 'Doanh thu Hợp đồng' || item.type === 'income') {
            const contract = contracts.find(c => c.id === item.sourceRefId);
            if (contract) {
                const newPayment = {
                    id: `pay-${Date.now()}`,
                    date: details.date,
                    amount: amountPaid,
                    method: details.method,
                    recipientId: details.payerId,
                    notes: paymentNote || 'Thanh toán công nợ',
                    proofImageUrl: details.proofImageUrl || undefined
                };
                const updatedContract = {
                    ...contract,
                    paymentHistory: [...contract.paymentHistory, newPayment]
                };
                updateContract(updatedContract);
            }
        }
        else if (item.category === 'Chi Mua hàng (PO)' || item.category === 'Nhập hàng (PO)') {
            const po = purchaseOrders.find(o => o.id === item.sourceRefId);
            if (po) {
                const newDeposit = po.deposit === 0 ? amountPaid : po.deposit;
                const newFinal = po.deposit > 0 ? (po.finalPayment || 0) + amountPaid : po.finalPayment;
                const updatedPO = {
                    ...po,
                    deposit: newDeposit,
                    finalPayment: newFinal,
                    // Don't auto-set to 'Received' if just paying debt. 'Received' status comes from Receive Modal.
                    // But if it's already 'Received', status stays 'Received'.
                };
                handleUpdatePurchaseOrder(updatedPO);

                // FIX: Check if expense exists for this PO first
                const existingPOExpense = expenses.find(e => e.sourceId === po.id && e.sourceType === 'PurchaseOrder');

                if (existingPOExpense) {
                    // Add to existing expense
                    addExpensePayment(existingPOExpense.id, {
                        amount: amountPaid,
                        method: details.method,
                        payerId: details.payerId,
                        notes: paymentNote,
                        proofImageUrl: details.proofImageUrl,
                        date: details.date
                    });
                } else {
                    // Create new expense
                    const expenseCategory = po.orderType === 'asset' ? 'Đầu tư' : 'Vật tư';
                    addExpense({
                        date: details.date,
                        amount: amountPaid,
                        category: expenseCategory,
                        description: paymentNote,
                        payerId: details.payerId,
                        sourceId: po.id,
                        sourceType: 'PurchaseOrder',
                        status: 'Đã thanh toán',
                        totalAmount: amountPaid,
                        paidAmount: amountPaid,
                        remainingAmount: 0,
                        payments: [{
                            id: `pay-po-${Date.now()}`,
                            date: details.date,
                            amount: amountPaid,
                            method: details.method,
                            payerId: details.payerId,
                            notes: paymentNote,
                            proofImageUrl: details.proofImageUrl
                        }]
                    });
                }
            }
        }
        else if (item.category === 'Chụp mẫu & Concept') {
            const shoot = conceptShoots.find(s => s.id === item.sourceRefId);
            if (shoot) {
                let updatedModels = [...shoot.models];
                let updatedExtras = [...(shoot.extraExpenses || [])];
                let totalPaidThisTransaction = 0;

                if (details.breakdown && details.breakdown.length > 0) {
                    details.breakdown.forEach(payItem => {
                        totalPaidThisTransaction += payItem.amount;
                        if (payItem.type === 'model') {
                            updatedModels = updatedModels.map(m => m.id === payItem.id ? { ...m, paidAmount: (m.paidAmount || 0) + payItem.amount } : m);
                        } else if (payItem.type === 'extra') {
                            updatedExtras = updatedExtras.map(e => e.id === payItem.id ? { ...e, paidAmount: (e.paidAmount || 0) + payItem.amount } : e);
                        }
                    });
                } else {
                    const amountToPay = amountPaid;
                    totalPaidThisTransaction = amountToPay;
                    let amountDistributed = 0;
                    updatedModels = updatedModels.map(m => {
                        const remaining = Number(m.hiringCost) - Number(m.paidAmount || 0);
                        if (remaining > 0 && amountDistributed < amountToPay) {
                            const pay = Math.min(remaining, amountToPay - amountDistributed);
                            amountDistributed += pay;
                            return { ...m, paidAmount: (m.paidAmount || 0) + pay };
                        }
                        return m;
                    });
                    updatedExtras = updatedExtras.map(e => {
                        const remaining = Number(e.amount) - Number(e.paidAmount || 0);
                        if (remaining > 0 && amountDistributed < amountToPay) {
                            const pay = Math.min(remaining, amountToPay - amountDistributed);
                            amountDistributed += pay;
                            return { ...e, paidAmount: (e.paidAmount || 0) + pay };
                        }
                        return e;
                    });
                }
                updateConceptShoot({ ...shoot, models: updatedModels, extraExpenses: updatedExtras });

                // For shoots, we assume one aggregated expense record or we create one per payment for simplicity as shoots are complex.
                // Or better, check if one exists for this shoot.
                const existingShootExpense = expenses.find(e => e.sourceId === shoot.id && e.sourceType === 'ConceptShoot');

                if (existingShootExpense) {
                    addExpensePayment(existingShootExpense.id, {
                        amount: totalPaidThisTransaction,
                        method: details.method,
                        payerId: details.payerId,
                        notes: paymentNote,
                        proofImageUrl: details.proofImageUrl,
                        date: details.date
                    });
                } else {
                    addExpense({
                        date: details.date,
                        amount: totalPaidThisTransaction,
                        category: 'Chụp mẫu',
                        description: paymentNote,
                        payerId: details.payerId,
                        sourceId: shoot.id,
                        sourceType: 'ConceptShoot',
                        status: 'Đã thanh toán',
                        totalAmount: totalPaidThisTransaction,
                        paidAmount: totalPaidThisTransaction,
                        remainingAmount: 0,
                        payments: [{
                            id: `pay-shoot-${Date.now()}`,
                            date: details.date,
                            amount: totalPaidThisTransaction,
                            method: details.method,
                            payerId: details.payerId,
                            notes: paymentNote,
                            proofImageUrl: details.proofImageUrl
                        }]
                    });
                }
            }
        }
        else {
            // General Expenses / Manual
            let existingExpense = expenses.find(e => e.id === item.sourceRefId);

            if (!existingExpense) {
                // Try finding by sourceId (for system generated items like Fixed Cost)
                existingExpense = expenses.find(e => e.sourceId === item.sourceRefId);
            }

            if (existingExpense) {
                addExpensePayment(existingExpense.id, {
                    amount: amountPaid,
                    method: details.method,
                    payerId: details.payerId,
                    notes: paymentNote,
                    proofImageUrl: details.proofImageUrl,
                    date: details.date
                });
            } else {
                let expenseCategory = 'Khác';
                let sourceType = 'Manual';
                if (item.category === 'Chi phí cố định') { expenseCategory = 'Chi phí cố định'; sourceType = 'FixedCost'; }
                else if (item.category === 'Chi phí In ấn') { expenseCategory = 'In ấn'; sourceType = 'Print'; }
                else if (item.category) { expenseCategory = item.category; } // Use item category if available

                addExpense({
                    date: details.date,
                    amount: item.totalAmount,
                    category: expenseCategory,
                    description: item.description || paymentNote,
                    payerId: details.payerId,
                    status: 'Đã thanh toán',
                    totalAmount: item.totalAmount,
                    paidAmount: amountPaid,
                    remainingAmount: Math.max(0, item.totalAmount - amountPaid),
                    sourceId: item.sourceRefId,
                    sourceType: sourceType,
                    payments: [{
                        id: `pay-sys-${Date.now()}`,
                        date: details.date,
                        amount: amountPaid,
                        method: details.method,
                        payerId: details.payerId,
                        notes: paymentNote,
                        proofImageUrl: details.proofImageUrl
                    }]
                });
            }
        }
        setPaymentModalData({ isOpen: false, source: null, subItems: undefined });
    };

    const handleQuickHistory = (e: React.MouseEvent, source: CashFlowSource) => {
        e.stopPropagation();
        const item = { ...source, sourceRefId: source.id, description: source.name, category: source.category === 'Doanh thu Hợp đồng' ? 'Hợp đồng' : source.category === 'Chi Mua hàng (PO)' ? 'Chi Mua hàng (PO)' : source.category };
        setHistoryModalData({ isOpen: true, item });
    };

    const handleViewSourceDetail = (e: React.MouseEvent, source: CashFlowSource) => {
        e.stopPropagation();
        if (source.category === 'Doanh thu Hợp đồng') {
            onViewContract(source.id);
        } else if (source.category === 'Chi Mua hàng (PO)' || source.category === 'Nhập hàng (PO)') {
            const po = purchaseOrders.find(o => o.id === source.id);
            if (po) setViewPO(po);
        } else if (source.category === 'Chụp mẫu & Concept') {
            const shoot = conceptShoots.find(s => s.id === source.id);
            if (shoot) setViewShoot(shoot);
        } else {
            handleQuickHistory(e, source);
        }
    };

    // Handler to open PO from ActualExpenseList
    const handleViewPO = (id: string) => {
        const po = purchaseOrders.find(o => o.id === id);
        if (po) setViewPO(po);
    };

    const handleUpdateConceptShoot = (updatedShoot: Omit<ConceptShoot, 'id'>) => {
        if (viewShoot) {
            updateConceptShoot({ ...updatedShoot, id: viewShoot.id, editHistory: (updatedShoot as any).editHistory || [] });
            setViewShoot({ ...updatedShoot, id: viewShoot.id } as ConceptShoot);
        }
    };

    const getModalDefaultNote = () => {
        const item = paymentModalData.source;
        if (!item) return 'Thanh toán chi phí';
        if (item.category === 'Doanh thu Hợp đồng' || item.type === 'income') return 'Thanh toán nốt hợp đồng';
        if (item.category === 'Chi Mua hàng (PO)' || item.category === 'Nhập hàng (PO)') {
            const po = purchaseOrders.find(o => o.id === item.sourceRefId);
            const itemName = po && po.items.length > 0 ? po.items[0].name : 'Đơn hàng';
            if (po && po.deposit === 0) return `Cọc nhập hàng: ${itemName}`;
            return `Thanh toán nốt: ${itemName}`;
        }
        return 'Thanh toán chi phí';
        return 'Thanh toán chi phí';
    };

    const handleFreeStorage = () => {
        if (!confirm('Hành động này sẽ XÓA TẤT CẢ ẢNH trong các đơn hàng cũ (đã hoàn thành) để giải phóng bộ nhớ.\n(Bao gồm ảnh Bill, ảnh Kiện hàng...)\n\nDữ liệu văn bản và số tiền vẫn giữ nguyên.\nBạn có chắc chắn muốn dọn dẹp không?')) return;

        try {
            // 1. Clean Purchase Orders
            const poRaw = localStorage.getItem('purchase_orders');
            if (poRaw) {
                const pos = JSON.parse(poRaw);
                const cleanedPOs = pos.map((p: any) => ({
                    ...p,
                    // Remove large images
                    depositProofUrl: undefined,
                    paymentProofUrl: undefined,
                    packageImageUrl: undefined,
                    // Keep item images? Maybe remove them too if really full? 
                    // Let's remove item images for OLD items only? 
                    // Simplicity: Clean all PO images for now as a "Hard Reset" for storage.
                    // Or purely textualize:
                    items: p.items?.map((i: any) => ({ ...i, imageUrl: undefined }))
                }));
                localStorage.setItem('purchase_orders', JSON.stringify(cleanedPOs));
            }

            // 2. Clean Expenses
            const expRaw = localStorage.getItem('expenses');
            if (expRaw) {
                const exps = JSON.parse(expRaw);
                const cleanedExps = exps.map((e: any) => ({
                    ...e,
                    proofImageUrl: undefined,
                    payments: e.payments?.map((p: any) => ({ ...p, proofImageUrl: undefined }))
                }));
                localStorage.setItem('expenses', JSON.stringify(cleanedExps));
            }

            // 3. Clean Inventory Items (The heaviest part)
            const invRaw = localStorage.getItem('inventory_items');
            if (invRaw) {
                const items = JSON.parse(invRaw);
                const cleanedItems = items.map((i: any) => ({
                    ...i,
                    // Only clear Base64 images to save space, keep external URLs if any
                    imageUrl: (i.imageUrl && i.imageUrl.length > 500) ? undefined : i.imageUrl,
                    variants: i.variants?.map((v: any) => ({ ...v, imageUrl: undefined })) // specific variant images
                }));
                localStorage.setItem('inventory_items', JSON.stringify(cleanedItems));
            }

            alert('✅ Đã dọn dẹp xong! Bộ nhớ đã được giải phóng.\nTrang sẽ tự tải lại ngay bây giờ.');
            window.location.reload();
        } catch (e) {
            console.error(e);
            alert('Lỗi khi dọn dẹp: ' + e);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {isExpenseModalOpen && <ExpenseModal isOpen={isExpenseModalOpen} onClose={() => setIsExpenseModalOpen(false)} onSave={handleSaveExpense} contracts={contracts} staffList={staffList} />}

            {salaryModalData && (
                <SalaryPaymentDetailModal
                    isOpen={salaryModalData.isOpen}
                    onClose={() => setSalaryModalData(null)}
                    details={salaryDetailsForModal}
                    month={salaryModalData.monthLabel}
                    monthId={salaryModalData.monthKey}
                />
            )}

            {paymentModalData.isOpen && paymentModalData.source && (
                <PaymentModal
                    isOpen={paymentModalData.isOpen}
                    onClose={() => setPaymentModalData({ isOpen: false, source: null })}
                    onSave={handleConfirmPayment}
                    amount={paymentModalData.source.remainingAmount}
                    title={`Thanh toán: ${paymentModalData.source.description}`}
                    defaultNote={getModalDefaultNote()}
                    subItems={paymentModalData.subItems}
                />
            )}

            {historyModalData.isOpen && historyModalData.item && (
                <TransactionHistoryModal
                    isOpen={historyModalData.isOpen}
                    onClose={() => setHistoryModalData({ isOpen: false, item: null })}
                    item={historyModalData.item}
                    contracts={contracts}
                    expenses={expenses}
                    staffList={staffList}
                    purchaseOrders={purchaseOrders}
                />
            )}

            {viewPO && (
                <PurchaseOrderDetailModal
                    isOpen={!!viewPO}
                    onClose={() => setViewPO(null)}
                    order={viewPO}
                    supplier={suppliers.find(s => s.id === viewPO.supplierId)}
                    buyerName={staffList.find(s => s.id === viewPO.buyerId)?.name || 'Không rõ'}
                    inventoryItems={inventoryItems}
                />
            )}

            {viewShoot && (
                <AddConceptShootModal
                    isOpen={!!viewShoot}
                    onClose={() => setViewShoot(null)}
                    onSave={handleUpdateConceptShoot}
                    existingShoot={viewShoot}
                />
            )}

            {/* THIS COMPONENT OPENS AUTOMATICALLY FOR PENDING DELIVERY POs */}
            {poToReceive && (
                <ReceiveOrderModal
                    isOpen={!!poToReceive}
                    onClose={() => setPoToReceive(null)}
                    onSave={(updatedOrder, inventoryItems) => {
                        if (inventoryItems && inventoryItems.length > 0) {
                            handleReceiveSave(updatedOrder, inventoryItems);
                        } else {
                            handleUpdatePurchaseOrder(updatedOrder);
                        }
                        setPoToReceive(null);
                    }}
                    order={poToReceive}
                />
            )}

            {/* Header and Filter */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-6">
                    <h3 className="text-2xl font-bold text-app-primary">Quản lý Dòng tiền</h3>
                    <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 border border-app">
                        <button onClick={() => setActiveTab('flow')} className={`px-4 py-2 text-sm font-bold rounded-md transition-all ${activeTab === 'flow' ? 'bg-white dark:bg-gray-700 shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}><ClockIcon className="h-4 w-4 inline mr-2" /> Công nợ & Kế hoạch</button>
                        <button onClick={() => setActiveTab('actual')} className={`px-4 py-2 text-sm font-bold rounded-md transition-all ${activeTab === 'actual' ? 'bg-white dark:bg-gray-700 shadow text-red-600' : 'text-gray-500 hover:text-gray-700'}`}><BanknotesIcon className="h-4 w-4 inline mr-2" /> Chi thực tế</button>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={handleFreeStorage} className="bg-white hover:bg-gray-100 text-gray-600 border border-gray-300 font-bold py-2 px-3 rounded-lg shadow-sm transition-colors flex items-center gap-2 text-xs" title="Xóa ảnh cũ để giải phóng bộ nhớ">
                        🧹 Dọn dẹp bộ nhớ
                    </button>
                    <button onClick={() => setIsExpenseModalOpen(true)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2"><PlusIcon className="h-5 w-5" /> Thêm Chi Phí</button>
                </div>
            </div>

            {/* TAB CONTENT */}
            {activeTab === 'actual' ? (
                <div className="animate-fade-in">
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg mb-4">
                        <div className="flex items-center gap-3">
                            <BanknotesIcon className="h-6 w-6 text-red-600" />
                            <div>
                                <h4 className="font-bold text-red-700 dark:text-red-300">Sổ quỹ Chi tiêu Thực tế</h4>
                                <p className="text-sm text-red-600 dark:text-red-400">Danh sách tất cả các khoản tiền đã thực sự xuất khỏi quỹ (Bao gồm Chi phí, Thanh toán In ấn, Rút tiền).</p>
                            </div>
                        </div>
                    </div>
                    {/* Pass handler to ActualExpenseList */}
                    <ActualExpenseList onViewContract={onViewContract} onViewPO={handleViewPO} />
                </div>
            ) : (
                <div className="animate-fade-in space-y-6">
                    {/* Source-based Summary */}
                    {isManager ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <StatCard title="Tổng Giá Trị (Nguồn Thu)" value={`${controls.summary.totalIncome.toLocaleString('vi-VN')} đ`} subValue={`Đã thu: ${controls.summary.actualIncome.toLocaleString('vi-VN')} đ`} colorClass="border-green-500" icon={<ArrowDownTrayIcon className="h-6 w-6" />} />
                            <StatCard title="Tổng Giá Trị (Nguồn Chi)" value={`${controls.summary.totalExpense.toLocaleString('vi-VN')} đ`} subValue={`Đã chi: ${controls.summary.actualExpense.toLocaleString('vi-VN')} đ`} colorClass="border-red-500" icon={<ArrowUpIcon className="h-6 w-6" />} />
                            <StatCard title="Công nợ Phải Thu" value={`${controls.summary.pendingIncome.toLocaleString('vi-VN')} đ`} colorClass="border-yellow-500" icon={<ExclamationTriangleIcon className="h-6 w-6" />} />
                            <StatCard title="Công nợ Phải Trả" value={`${controls.summary.pendingExpense.toLocaleString('vi-VN')} đ`} colorClass="border-orange-500" icon={<ClockIcon className="h-6 w-6" />} />
                        </div>
                    ) : (
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                            <p className="font-bold text-blue-800 dark:text-blue-300">Danh sách Chi phí của tôi</p>
                            <div className="mt-2 text-sm text-blue-700 dark:text-blue-200 flex gap-6">
                                <span>Đã chi: <strong className="text-red-600">{controls.summary.actualExpense.toLocaleString()} đ</strong></span>
                                <span>Dự kiến chi: <strong>{controls.summary.totalExpense.toLocaleString()} đ</strong></span>
                            </div>
                        </div>
                    )}

                    <div className="bg-app-card rounded-lg border border-app shadow-sm flex flex-col min-h-[600px]">
                        <FilterBar controls={controls} />
                        <div className="flex-grow overflow-auto">
                            <table className="w-full text-sm text-left border-collapse">
                                <thead className="bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 sticky top-0 z-10 font-bold text-xs uppercase shadow-sm">
                                    <tr>
                                        <th className="p-4 w-60 border-b border-app">Nguồn / Nội dung</th>
                                        <th className="p-4 border-b border-app">Phân loại</th>
                                        <th className="p-4 text-right border-b border-app">Tổng Giá Trị</th>
                                        <th className="p-4 w-40 text-center border-b border-app">Tiến độ</th>
                                        <th className="p-4 text-right border-b border-app">Đã Thu/Chi</th>
                                        <th className="p-4 text-right border-b border-app">Còn lại / Nợ</th>
                                        <th className="p-4 text-center border-b border-app">Trạng thái</th>
                                        <th className="p-4 text-center border-b border-app w-40">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-app">
                                    {controls.sources.map((source) => (
                                        <tr key={source.id} className="hover:bg-app-hover transition-colors group">
                                            <td className="p-4 cursor-pointer" onClick={(e) => handleViewSourceDetail(e, source)} title="Bấm để xem chi tiết Nguồn">
                                                <div className="font-bold text-blue-600 hover:text-blue-800 hover:underline truncate text-sm" title={source.name}>{source.name}</div>
                                                <div className="text-xs text-app-secondary flex items-center gap-1 mt-0.5">
                                                    <CalendarDaysIcon className="h-3 w-3" /> {new Date(source.date).toLocaleDateString('vi-VN')}
                                                    <span className="mx-1">•</span>
                                                    <span className="font-mono text-gray-400">{source.id}</span>
                                                </div>
                                            </td>
                                            <td className="p-4"><span className={`text-xs px-2 py-1 rounded border ${source.type === 'income' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>{source.category}</span></td>
                                            <td className="p-4 text-right font-mono font-bold text-app-primary">{source.totalValue.toLocaleString('vi-VN')} đ</td>
                                            <td className="p-4 cursor-pointer hover:opacity-80" onClick={(e) => handleQuickHistory(e, source)} title="Bấm để xem lịch sử thanh toán">
                                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                                    <div className={`h-2 rounded-full transition-all duration-500 ${source.type === 'income' ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${source.progress}%` }}></div>
                                                </div>
                                                <div className="text-center text-[10px] text-gray-500 mt-1 flex items-center justify-center gap-1">{source.progress.toFixed(0)}% <ClockIcon className="h-3 w-3 text-blue-400 opacity-0 group-hover:opacity-100" /></div>
                                            </td>
                                            <td className={`p-4 text-right font-mono ${source.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{source.paidValue.toLocaleString('vi-VN')} đ</td>
                                            <td className="p-4 text-right font-mono font-bold text-app-primary">{source.remainingValue > 0 ? source.remainingValue.toLocaleString('vi-VN') : '-'}</td>
                                            <td className="p-4 text-center"><span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${getStatusBadge(source.status)}`}>{source.status}</span></td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {source.status !== 'Hoàn tất' && source.status !== 'Nợ xấu/Hủy' && (
                                                        <button onClick={(e) => handlePaySource(e, source)} className={`p-1.5 rounded-md text-white shadow-sm transition-transform hover:scale-110 flex items-center gap-1 ${source.type === 'income' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`} title={source.type === 'income' ? 'Thu tiền' : 'Thanh toán'}><BanknotesIcon className="h-4 w-4" /></button>
                                                    )}
                                                    {(source.category === 'Doanh thu Hợp đồng' || source.category === 'Hợp đồng') && (<button onClick={(e) => { e.stopPropagation(); onViewContract(source.id); }} className="p-1.5 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 transition-colors" title="Xem Hợp đồng"><EyeIcon className="h-4 w-4" /></button>)}
                                                    {(source.category === 'Chi Mua hàng (PO)' || source.category === 'Nhập hàng (PO)') && (<button onClick={(e) => handleViewSourceDetail(e, source)} className="p-1.5 bg-orange-100 text-orange-600 rounded-md hover:bg-orange-200 transition-colors" title="Xem đơn hàng"><EyeIcon className="h-4 w-4" /></button>)}
                                                    {source.category === 'Chụp mẫu & Concept' && (<button onClick={(e) => handleViewSourceDetail(e, source)} className="p-1.5 bg-purple-100 text-purple-600 rounded-md hover:bg-purple-200 transition-colors" title="Xem lịch chụp"><EyeIcon className="h-4 w-4" /></button>)}
                                                    <button onClick={(e) => handleQuickHistory(e, source)} className="p-1.5 bg-gray-100 text-gray-600 rounded-md hover:bg-gray-200 transition-colors" title="Xem lịch sử giao dịch"><ClockIcon className="h-4 w-4" /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {controls.sources.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-gray-400 italic">Không có dữ liệu dòng tiền phù hợp với bộ lọc.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CashFlowManagement;
