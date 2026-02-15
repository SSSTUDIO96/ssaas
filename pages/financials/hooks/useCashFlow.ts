
import { useMemo } from 'react';
import { useContracts, useInventory, usePersonnel } from '../../../contexts/AppContext';
import { useSalaryData } from '../../personnel/useSalaryData';
import { ComboPackage } from '../../../types';
import { initialPrintProducts } from '../../../data/pricing/printProducts';
import { generatePaymentSchedule, calculateMonthlyStaffSalary, calculatePOValue } from '../../../utils/financialUtils'; // Import Shared Logic

export interface CashFlowItem {
    id: string;
    date: string;
    category: string;
    description: string;
    type: 'income' | 'expense';
    source: 'system' | 'manual';
    sourceRefId?: string;
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    status: 'Chưa thanh toán' | 'Thanh toán 1 phần' | 'Đã thanh toán';
    progress: number;
    customerName?: string;
    payerId?: number;
}

export interface CashFlowSource {
    id: string;
    name: string;
    category: string;
    type: 'income' | 'expense';
    date: string;
    totalValue: number;
    paidValue: number;
    remainingValue: number;
    status: 'Hoàn tất' | 'Thanh toán 1 phần' | 'Chưa thanh toán' | 'Nợ xấu/Hủy';
    progress: number;
    details?: any;
    payerId?: number;
}

interface UseCashFlowProps {
    startDate?: string;
    endDate?: string;
}

export const useCashFlow = ({ startDate, endDate }: UseCashFlowProps) => {
    const { contracts, expenses, withdrawals, fixedPayments, printPayments, conceptShoots, monthlyAdjustments } = useContracts();
    const { purchaseOrders } = useInventory();
    const { staffList, salaryRules } = usePersonnel(); // Import salaryRules
    const { actualRecords } = useSalaryData();

    // Helper to check date range (String based comparison is safer for YYYY-MM-DD)
    const isInRange = (dateStr: string | null | undefined) => {
        if (!dateStr) return false;

        // Normalize DD/MM/YYYY to YYYY-MM-DD for comparison
        let normalizedDate = dateStr;
        if (dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
            const parts = dateStr.split('/');
            normalizedDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        } else if (dateStr.includes('T')) {
            normalizedDate = dateStr.split('T')[0];
        }

        // startDate/endDate are expected to be YYYY-MM-DD strings from parent

        if (startDate && normalizedDate < startDate) return false;
        if (endDate && normalizedDate > endDate) return false;

        return true;
    };

    const cashFlowItems = useMemo(() => {
        const items: CashFlowItem[] = [];

        // --- 1. INCOME: CONTRACTS ---
        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;

            let schedule = contract.paymentSchedule;
            const totalPaidSoFar = contract.paymentHistory.reduce((sum, p) => sum + p.amount, 0);

            if (!schedule || schedule.length === 0) {
                schedule = generatePaymentSchedule(contract.finalAmount, totalPaidSoFar, contract.items, contract.cachedConfig, contract.creationDate);
            } else {
                // No debug log here either, as per instruction
            }

            let runningTotal = 0;
            schedule.forEach((installment, index) => {
                runningTotal += installment.amount;
                // ... (existing logic) ...
                const prevRunningTotal = runningTotal - installment.amount;
                let status: CashFlowItem['status'] = 'Chưa thanh toán';
                let paidForThisStep = 0;
                let remainingForThisStep = installment.amount;
                let payerId: number | undefined = undefined;

                if (totalPaidSoFar > prevRunningTotal) {
                    // ...
                    const lastPayment = contract.paymentHistory[contract.paymentHistory.length - 1];
                    if (lastPayment) payerId = lastPayment.recipientId;
                }

                if (totalPaidSoFar >= runningTotal - 1000) {
                    status = 'Đã thanh toán'; paidForThisStep = installment.amount; remainingForThisStep = 0;
                } else if (totalPaidSoFar > prevRunningTotal) {
                    status = 'Thanh toán 1 phần'; paidForThisStep = totalPaidSoFar - prevRunningTotal; remainingForThisStep = installment.amount - paidForThisStep;
                }
                const progress = installment.amount > 0 ? (paidForThisStep / installment.amount) * 100 : 0;

                const inRange = installment.date && isInRange(installment.date);
                if (inRange && installment.amount > 0) {
                    items.push({ id: `inc-contract-${contract.id}-step-${index}`, date: installment.date!, category: 'Hợp đồng', description: `${installment.description} (${contract.customerInfo?.name || 'Khách lẻ'})`, customerName: contract.customerInfo?.name || 'Khách lẻ', type: 'income', source: 'system', sourceRefId: contract.id, totalAmount: installment.amount, paidAmount: paidForThisStep, remainingAmount: remainingForThisStep, status, progress, payerId });
                }
            });
        });

        // --- 2. EXPENSE: PURCHASE ORDERS ---
        purchaseOrders.forEach(po => {
            if (!isInRange(po.orderDate)) return;
            // FIX: Removed "po.status === 'Đã nhận'" check so paid POs still show in history
            if (po.status === 'Đã hủy') return;

            const { goodsPrice: totalAmount, totalAmount: totalWithShipping } = calculatePOValue(po);

            // Calculate total paid including deposit and final payment
            const paidAmount = (po.deposit || 0) + (po.finalPayment || 0);

            // Calculate remaining. If paidAmount >= totalAmount, remaining is 0
            const remaining = Math.max(0, totalWithShipping - paidAmount);

            // Recalculate Total with Shipping for accurate progress
            const progress = totalWithShipping > 0 ? (paidAmount / totalWithShipping) * 100 : 0;

            let status: CashFlowItem['status'] = 'Chưa thanh toán';
            if (remaining <= 0) status = 'Đã thanh toán';
            else if (paidAmount > 0) status = 'Thanh toán 1 phần';

            const itemCount = po.items.length;
            const firstName = po.items[0]?.name || 'Mặt hàng';
            const description = itemCount > 1 ? `${firstName} (+${itemCount - 1} món)` : firstName;

            items.push({
                id: `exp-po-${po.id}`,
                date: po.orderDate,
                category: 'Nhập hàng (PO)',
                description: `${description} (${po.id})`,
                type: 'expense',
                source: 'system',
                sourceRefId: po.id,
                totalAmount: totalWithShipping,
                paidAmount: paidAmount,
                remainingAmount: remaining,
                status,
                progress,
                payerId: po.buyerId
            });
        });

        // --- 3. EXPENSE: CONCEPT SHOOTS ---
        conceptShoots.forEach(shoot => {
            if (!isInRange(shoot.shootDate)) return;
            const modelCost = shoot.models.reduce((sum, m) => sum + Number(m.hiringCost || 0), 0);
            const extraCost = (shoot.extraExpenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0);
            const totalAmount = modelCost + extraCost;
            const modelPaid = shoot.models.reduce((sum, m) => sum + Number(m.paidAmount || 0), 0);
            const extraPaid = (shoot.extraExpenses || []).reduce((sum, e) => sum + Number(e.paidAmount || 0), 0);
            const paidAmount = modelPaid + extraPaid;
            const remainingAmount = Math.max(0, totalAmount - paidAmount);
            const progress = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;
            let status: CashFlowItem['status'] = 'Chưa thanh toán';
            if (remainingAmount <= 0 && totalAmount > 0) status = 'Đã thanh toán'; else if (paidAmount > 0) status = 'Thanh toán 1 phần';
            const shootDateFormatted = new Date(shoot.shootDate).toLocaleDateString('vi-VN');
            const linkedExpenses = expenses.filter(e => e.sourceId === shoot.id);
            const primaryPayerId = linkedExpenses.length > 0 ? linkedExpenses[0].payerId : undefined;
            if (totalAmount > 0) {
                items.push({ id: `exp-shoot-${shoot.id}`, date: shoot.shootDate, category: 'Chụp mẫu & Concept', description: `Chi phí Concept: ${shoot.conceptGroup} (Ngày chụp: ${shootDateFormatted})`, type: 'expense', source: 'system', sourceRefId: shoot.id, totalAmount, paidAmount, remainingAmount, status, progress, customerName: 'Ekip Studio', payerId: primaryPayerId });
            }
        });

        // --- 4. EXPENSE: SALARY (USING DYNAMIC RULES) ---
        if (startDate && endDate) {
            const startD = new Date(startDate);
            const endD = new Date(endDate);
            const currentIterator = new Date(startD);
            currentIterator.setDate(1);
            while (currentIterator <= endD) {
                const year = currentIterator.getFullYear();
                const month = currentIterator.getMonth() + 1;
                const salaryPayDateStr = `${year}-${String(month).padStart(2, '0')}-10`;
                if (isInRange(salaryPayDateStr)) {
                    const workDate = new Date(year, month - 2, 1);
                    const workMonth = workDate.getMonth() + 1;
                    const workYear = workDate.getFullYear();
                    const workMonthKey = `${workYear}-${String(workMonth).padStart(2, '0')}`;
                    const salarySourceId = `salary-group-${workMonthKey}`;
                    let totalObligation = 0;
                    staffList.forEach(s => {
                        if (s.id !== 999 && s.id !== 998) {
                            // PASS DYNAMIC RULES HERE
                            const payroll = calculateMonthlyStaffSalary(s, workMonthKey, actualRecords, monthlyAdjustments, [], [], [], [], [], [], salaryRules);
                            totalObligation += Math.max(0, payroll.totalSalary);
                        }
                    });
                    const relevantExpenses = expenses.filter(e => (e.sourceType === 'Salary' && e.sourceId?.includes(workMonthKey)) || (e.category === 'Lương' && e.description.includes(`tháng ${workMonth}`)));
                    const paidAmount = relevantExpenses.reduce((sum, e) => sum + (e.paidAmount || e.amount), 0);
                    const payerId = relevantExpenses.length > 0 ? relevantExpenses[0].payerId : undefined;
                    const remaining = Math.max(0, totalObligation - paidAmount);
                    const progress = totalObligation > 0 ? (paidAmount / totalObligation) * 100 : 0;
                    let status: CashFlowItem['status'] = 'Chưa thanh toán';
                    if (remaining <= 1000) status = 'Đã thanh toán'; else if (paidAmount > 0) status = 'Thanh toán 1 phần';
                    if (totalObligation > 0) {
                        items.push({ id: `exp-salary-group-${workMonthKey}`, date: salaryPayDateStr, category: 'Quỹ Lương', description: `Trả lương Tháng ${workMonth}/${workYear}`, type: 'expense', source: 'system', sourceRefId: salarySourceId, totalAmount: totalObligation, paidAmount, remainingAmount: remaining, status, progress, payerId });
                    }
                }
                currentIterator.setMonth(currentIterator.getMonth() + 1);
            }
        }

        // --- 5. FIXED COSTS ---
        if (startDate && endDate) {
            const startD = new Date(startDate);
            const endD = new Date(endDate);
            const currentIterator = new Date(startD);
            currentIterator.setDate(1);
            while (currentIterator <= endD) {
                const year = currentIterator.getFullYear();
                const month = currentIterator.getMonth() + 1;
                const monthId = `${year}-${month}`;
                fixedPayments.forEach(fp => {
                    const daysInMonth = new Date(year, month, 0).getDate();
                    const dueDay = Math.min(fp.dueDate, daysInMonth);
                    const dueDateStr = `${year}-${String(month).padStart(2, '0')}-${String(dueDay).padStart(2, '0')}`;
                    if (isInRange(dueDateStr)) {
                        const sourceId = `fp-${fp.id}-${monthId}`;
                        const relevantExpenses = expenses.filter(e => e.sourceId === sourceId);
                        const paidAmount = relevantExpenses.reduce((sum, e) => sum + (e.paidAmount || e.amount), 0);
                        const totalAmount = fp.amount;
                        const remaining = Math.max(0, totalAmount - paidAmount);
                        const progress = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;
                        let status: CashFlowItem['status'] = 'Chưa thanh toán';
                        if (remaining <= 0) status = 'Đã thanh toán'; else if (paidAmount > 0) status = 'Thanh toán 1 phần';
                        if (fp.autoDeduct && new Date() >= new Date(dueDateStr)) { status = 'Đã thanh toán'; }
                        const payerId = relevantExpenses.length > 0 ? relevantExpenses[0].payerId : undefined;
                        items.push({ id: `exp-fixed-gen-${sourceId}`, date: dueDateStr, category: 'Chi phí cố định', description: `${fp.description} (Tháng ${month})`, type: 'expense', source: 'system', sourceRefId: sourceId, totalAmount, paidAmount: (status === 'Đã thanh toán' && paidAmount === 0) ? totalAmount : paidAmount, remainingAmount: (status === 'Đã thanh toán') ? 0 : remaining, status, progress: (status === 'Đã thanh toán') ? 100 : progress, payerId });
                    }
                });
                currentIterator.setMonth(currentIterator.getMonth() + 1);
            }
        }

        // --- 6. PRINT DEBTS ---
        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;
            const mainItem = contract.items.find(i => i.type === 'Gói Combo');
            if (mainItem && mainItem.productHandoverInfo) {
                const handover = mainItem.productHandoverInfo;
                const status = handover.productHandoverStatus || '';
                const isSentToPrint = ['Sửa OK Chờ gửi in', 'Đã gửi xưởng in', 'Đã nhận lỗi gửi in lại', 'Đã nhận kiểm tra ok', 'Bàn giao khách hàng ok'].includes(status);
                if (isSentToPrint) {
                    let cost = 0;
                    const pkg = mainItem.item as ComboPackage;
                    pkg.productInfo.includedPrints.forEach(p => { const details = initialPrintProducts.find(ip => ip.id === p.productId); if (details) cost += details.costPrice * p.quantity; });
                    handover.printedProductInfo?.addedProducts.forEach(p => { const details = initialPrintProducts.find(ip => ip.id === p.productId); if (details) cost += details.costPrice * p.quantity; });
                    if (cost > 0) {
                        const obligationDate = handover.printedProductInfo?.returnDate || new Date().toISOString().split('T')[0];
                        if (isInRange(obligationDate)) {
                            const relevantPrintPayments = printPayments.filter(p => p.paidForContractIds.includes(contract.id));
                            const paidAmount = relevantPrintPayments.reduce((sum, p) => sum + p.amount, 0);
                            const remaining = Math.max(0, cost - paidAmount);
                            const progress = cost > 0 ? (paidAmount / cost) * 100 : 0;
                            let debtStatus: CashFlowItem['status'] = 'Chưa thanh toán';
                            if (remaining <= 0) debtStatus = 'Đã thanh toán'; else if (paidAmount > 0) debtStatus = 'Thanh toán 1 phần';
                            const payerId = relevantPrintPayments.length > 0 ? relevantPrintPayments[0].payerId : undefined;
                            items.push({ id: `exp-print-${contract.id}`, date: obligationDate, category: 'Chi phí In ấn', description: `In ấn HĐ ${contract.id} (${contract.customerInfo.name})`, customerName: contract.customerInfo.name, type: 'expense', source: 'system', sourceRefId: contract.id, totalAmount: cost, paidAmount, remainingAmount: remaining, status: debtStatus, progress, payerId });
                        }
                    }
                }
            }
        });

        // --- 7. EXPENSE: MANUAL ---
        expenses.forEach(e => {
            if (!isInRange(e.date)) return;
            // FIX: Exclude PurchaseOrder, FixedCost, Salary, ConceptShoot to avoid duplicates.
            if (e.sourceType === 'Salary' || e.sourceType === 'ConceptShoot' || e.sourceType === 'PurchaseOrder' || e.sourceType === 'FixedCost' || e.sourceId?.startsWith('fp-')) return;

            const total = e.totalAmount || e.amount;
            const paid = e.paidAmount !== undefined ? e.paidAmount : (e.status === 'Đã thanh toán' ? e.amount : 0);
            const remaining = Math.max(0, total - paid);
            const status = e.status || (remaining <= 0 ? 'Đã thanh toán' : 'Chưa thanh toán');
            items.push({ id: `exp-manual-${e.id}`, date: e.date, category: e.category, description: e.description, type: 'expense', source: 'manual', sourceRefId: e.id, totalAmount: total, paidAmount: paid, remainingAmount: remaining, status: status, progress: total > 0 ? (paid / total) * 100 : 0, payerId: e.payerId });
        });

        // 8. WITHDRAWALS
        withdrawals.forEach(w => {
            if (!isInRange(w.date)) return;
            items.push({ id: `exp-withdraw-${w.id}`, date: w.date, category: 'Rút lợi nhuận', description: w.notes, type: 'expense', source: 'manual', totalAmount: w.amount, paidAmount: w.amount, remainingAmount: 0, status: 'Đã thanh toán', progress: 100, payerId: 999 });
        });

        return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [contracts, expenses, purchaseOrders, actualRecords, staffList, withdrawals, fixedPayments, startDate, endDate, printPayments, conceptShoots, monthlyAdjustments, salaryRules]);

    const cashFlowSources = useMemo(() => {
        const sources: CashFlowSource[] = [];
        const incomeItems = cashFlowItems.filter(i => i.type === 'income');
        const contractIds = Array.from(new Set(incomeItems.map(i => i.sourceRefId).filter(Boolean)));
        contractIds.forEach(cId => {
            const contract = contracts.find(c => c.id === cId);
            if (contract) {
                const total = contract.finalAmount;
                const paid = contract.paymentHistory.reduce((s, p) => s + p.amount, 0);
                const remaining = Math.max(0, total - paid);
                let status: CashFlowSource['status'] = 'Chưa thanh toán';
                if (contract.status === 'Đã hủy') status = 'Nợ xấu/Hủy'; else if (remaining <= 1000) status = 'Hoàn tất'; else if (paid > 0) status = 'Thanh toán 1 phần';
                const creatorId = contract.paymentHistory[0]?.recipientId;
                sources.push({ id: contract.id, name: `Hợp đồng ${contract.id} - ${contract.customerInfo.name}`, category: 'Doanh thu Hợp đồng', type: 'income', date: contract.creationDate, totalValue: total, paidValue: paid, remainingValue: remaining, status, progress: total > 0 ? (paid / total) * 100 : 0, details: contract, payerId: creatorId });
            }
        });
        const expenseItems = cashFlowItems.filter(i => i.type === 'expense');
        expenseItems.forEach(item => {
            let status: CashFlowSource['status'] = 'Chưa thanh toán';
            if (item.status === 'Đã thanh toán') status = 'Hoàn tất'; else if (item.status === 'Thanh toán 1 phần') status = 'Thanh toán 1 phần';
            sources.push({ id: item.sourceRefId || item.id, name: item.description, category: item.category, type: 'expense', date: item.date, totalValue: item.totalAmount, paidValue: item.paidAmount, remainingValue: item.remainingAmount, status, progress: item.progress, payerId: item.payerId });
        });
        return sources.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [cashFlowItems, contracts]);

    const summary = useMemo(() => {
        return cashFlowItems.reduce((acc, item) => {
            if (item.type === 'income') {
                acc.totalIncome += item.totalAmount; acc.actualIncome += item.paidAmount; acc.pendingIncome += item.remainingAmount;
            } else {
                acc.totalExpense += item.totalAmount; acc.actualExpense += item.paidAmount; acc.pendingExpense += item.remainingAmount;
            }
            return acc;
        }, { totalIncome: 0, actualIncome: 0, pendingIncome: 0, totalExpense: 0, actualExpense: 0, pendingExpense: 0 });
    }, [cashFlowItems]);

    return { cashFlowItems, cashFlowSources, summary };
};
