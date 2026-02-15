
import { useMemo } from 'react';
import { useContracts, useInventory, usePersonnel } from '../../../contexts/AppContext';
import { FinancialCalendarEvent } from '../useFinancialData';
import { useCashFlow } from './useCashFlow';

interface UseFinancialOverviewProps {
    selectedDate: Date;
}

export const useFinancialOverview = ({ selectedDate }: UseFinancialOverviewProps) => {
    const { contracts, expenses, withdrawals, printPayments, balanceAdjustments } = useContracts();
    const { staffList } = usePersonnel();
    const { purchaseOrders } = useInventory(); // Get POs

    // 1. Calculate Date Range for the selected month
    const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const startOfMonthStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-01`;
    const endOfMonthStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(endOfMonth.getDate()).padStart(2, '0')}`;

    // 2. GET DATA FROM SINGLE SOURCE (useCashFlow) for Obligations (Phát sinh)
    const { cashFlowItems, summary } = useCashFlow({ startDate: startOfMonthStr, endDate: endOfMonthStr });

    // Helper map for staff names
    const staffMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);

    return useMemo(() => {
        // --- A. OBLIGATIONS / PLANNED ITEMS ---
        const obligationEvents: FinancialCalendarEvent[] = cashFlowItems.map(item => {
            return {
                id: `obl-${item.id}`,
                date: item.date,
                amount: item.totalAmount,
                description: `${item.category}: ${item.description} (${item.status})`,
                customerName: item.customerName || (item.category === 'Hợp đồng' ? item.description.split('-')[0].trim() : 'Hệ thống'),
                contractId: item.sourceRefId,
                type: 'scheduled' as const,
                flow: item.type
            };
        });

        // --- B. ACTUAL CASH MOVEMENTS (From Payment History) ---

        // 1. Income from Contracts (FILTER POSITIVE ONLY to avoid double counting refunds as negative income)
        const actualIncomeEvents: FinancialCalendarEvent[] = contracts.flatMap(c =>
            c.paymentHistory.map(p => ({
                id: p.id,
                date: p.date,
                amount: p.amount,
                description: `Thực thu: ${p.notes || 'Thanh toán'} (${c.customerInfo.name})`,
                customerName: c.customerInfo.name,
                contractId: c.id,
                type: 'actual' as const,
                flow: 'income' as const
            }))
        ).filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth && e.amount > 0; // Only positive amounts count as Revenue
        });

        // 2. Expenses (All types consolidated)
        const actualExpenseEvents: FinancialCalendarEvent[] = expenses.flatMap(e => {
            const parentDesc = e.description;
            if (e.payments && e.payments.length > 0) {
                return e.payments.map(p => ({
                    id: p.id,
                    date: p.date,
                    amount: p.amount,
                    description: `Thực chi: ${p.notes || parentDesc}`,
                    customerName: staffMap.get(p.payerId || e.payerId) || 'Hệ thống',
                    type: 'payment' as const,
                    flow: 'expense' as const,
                    contractId: e.contractId
                }));
            } else if (e.paidAmount > 0 || e.status === 'Đã thanh toán') {
                // Legacy support for expenses without sub-payments
                return [{
                    id: `pay-${e.id}`,
                    date: e.date,
                    amount: e.paidAmount || e.amount,
                    description: `Thực chi: ${parentDesc}`,
                    customerName: staffMap.get(e.payerId) || 'Hệ thống',
                    type: 'payment' as const,
                    flow: 'expense' as const,
                    contractId: e.contractId
                }];
            }
            return [];
        }).filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth;
        }) as FinancialCalendarEvent[];

        // 3. Print Payments
        const actualPrintEvents: FinancialCalendarEvent[] = printPayments.map(p => ({
            id: p.id,
            date: p.date,
            amount: p.amount,
            description: `Thực chi: ${p.notes || 'Thanh toán in ấn'}`,
            customerName: 'Xưởng in',
            contractId: p.paidForContractIds.join(', '),
            type: 'payment' as const,
            flow: 'expense' as const
        })).filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        // 4. Withdrawals
        const withdrawalEvents: FinancialCalendarEvent[] = withdrawals.map(w => ({
            id: `wd-${w.id}`,
            date: w.date,
            amount: w.amount,
            description: `Rút tiền: ${w.notes}`,
            customerName: 'Chủ Studio',
            type: 'payment' as const,
            flow: 'expense' as const
        })).filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        // 5. PO Direct Payments (Fallback for missing Expenses)
        const poPayments: FinancialCalendarEvent[] = [];
        purchaseOrders.forEach(po => {
            // Find expenses linked to this PO
            const linkedExpenses = expenses.filter(e => e.sourceId === po.id && e.sourceType === 'PurchaseOrder');
            const totalExpenseValue = linkedExpenses.reduce((sum, e) => sum + e.amount, 0);

            // 1. Check Deposit
            if (po.deposit > 0) {
                const hasDepositMatch = linkedExpenses.some(e => Math.abs(e.amount - po.deposit) < 1000 || (e.payments && e.payments.some(p => Math.abs(p.amount - po.deposit) < 1000)));

                if (!hasDepositMatch && totalExpenseValue < po.deposit) {
                    poPayments.push({
                        id: `po-dep-fallback-${po.id}`,
                        date: po.orderDate,
                        amount: po.deposit,
                        description: `Thực chi: Cọc PO ${po.id}`,
                        customerName: 'NCC (PO)',
                        contractId: po.id, // Ensure this ID allows linking back to PO
                        type: 'payment' as const,
                        flow: 'expense' as const
                    });
                }
            }

            // 2. Check Final Payment
            if ((po.finalPayment || 0) > 0) {
                const finalAmt = po.finalPayment!;
                const poTotal = po.deposit + finalAmt;

                const hasFinalMatch = linkedExpenses.some(e => Math.abs(e.amount - finalAmt) < 1000 || (e.payments && e.payments.some(p => Math.abs(p.amount - finalAmt) < 1000)));

                if (!hasFinalMatch && totalExpenseValue < poTotal - 1000) {
                    const dateStr = po.receiptDate || po.updatedAt || new Date().toISOString();

                    poPayments.push({
                        id: `po-fin-fallback-${po.id}`,
                        date: dateStr,
                        amount: finalAmt,
                        description: `Thực chi: Hoàn tất PO ${po.id}`,
                        customerName: 'NCC (PO)',
                        contractId: po.id,
                        type: 'payment' as const,
                        flow: 'expense' as const
                    });
                }
            }
        });

        const poEventsFiltered = poPayments.filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        // --- C. COMBINE EVENTS ---
        const financialCalendarEvents = [
            ...obligationEvents,
            ...actualIncomeEvents,
            ...actualExpenseEvents,
            ...actualPrintEvents,
            ...withdrawalEvents,
            ...poEventsFiltered
        ].filter(e => e.amount > 0);

        // --- D. KPIS ---
        const actualRevenueThisMonth = actualIncomeEvents.reduce((sum, e) => sum + e.amount, 0);

        // Cash vs Transfer breakdown for revenue
        const revenueCash = contracts.flatMap(c =>
            c.paymentHistory.filter(p => {
                const d = new Date(p.date);
                return d >= startOfMonth && d <= endOfMonth && p.amount > 0
                    && (p.method === 'Tiền mặt' || p.method === 'cash' || p.method === 'Ship/COD (Tiền mặt)' || !p.method);
            }).map(p => p.amount)
        ).reduce((s, a) => s + a, 0);
        const revenueTransfer = actualRevenueThisMonth - revenueCash;

        const totalCashOutThisMonth =
            actualExpenseEvents.reduce((sum, e) => sum + e.amount, 0) +
            actualPrintEvents.reduce((sum, e) => sum + e.amount, 0) +
            poEventsFiltered.reduce((sum, e) => sum + e.amount, 0);

        const withdrawalsTotal = withdrawalEvents.reduce((sum, e) => sum + e.amount, 0);
        const actualProfitThisMonth = actualRevenueThisMonth - totalCashOutThisMonth;

        // --- E. BALANCE CALCULATION WITH MANUAL ADJUSTMENT ---
        const currentMonthKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth() + 1}`;
        const manualAdjustment = balanceAdjustments.find(b => b.month === currentMonthKey);

        const openingBalance = manualAdjustment ? manualAdjustment.amount : 0;
        const closingBalance = openingBalance + actualProfitThisMonth - withdrawalsTotal;

        // Opening balance cash/transfer split
        const openingCash = (manualAdjustment as any)?.cashAmount ?? openingBalance;
        const openingTransfer = (manualAdjustment as any)?.transferAmount ?? 0;

        // Closing balance by method
        const closingCash = openingCash + revenueCash - withdrawalsTotal;
        const closingTransfer = openingTransfer + revenueTransfer;

        // --- Calculate Estimated Revenue (Contract Value This Month) ---
        const contractValueThisMonth = cashFlowItems
            .filter(i => i.type === 'income' && (i.category === 'Hợp đồng' || i.category === 'Doanh thu Hợp đồng'))
            .reduce((sum, i) => sum + i.totalAmount, 0);

        // Breakdown logic...
        // Consolidate expenses + print payments
        const relevantExpenses = [
            ...expenses.flatMap(e => (e.payments || []).map(p => ({ ...p, category: e.category }))),
            ...printPayments.map(p => ({ ...p, category: 'In ấn' })),
            ...poEventsFiltered.map(p => ({
                id: p.id,
                date: p.date,
                amount: p.amount,
                category: 'Nhập hàng (PO)', // Categorize PO fallback as Material/Investment
                method: 'Chuyển khoản'
            }))
        ].filter(p => {
            const d = new Date(p.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        const salaryTotal = relevantExpenses.filter(e => e.category === 'Lương').reduce((sum, e) => sum + e.amount, 0);
        const fixedTotal = relevantExpenses.filter(e => e.category === 'Chi phí cố định').reduce((sum, e) => sum + e.amount, 0);
        const printTotalCombined = relevantExpenses.filter(e => e.category === 'In ấn').reduce((sum, e) => sum + e.amount, 0);

        // Investment (PO Assets + Manual Investment Expenses + Concept Shoots)
        const totalInvestment = relevantExpenses
            .filter(e => ['Đầu tư', 'Thiết bị', 'Vật tư', 'Chụp mẫu'].includes(e.category) || e.category === 'Nhập hàng (PO)')
            .reduce((sum, e) => sum + e.amount, 0);

        // Refund Expenses (Categorized as "Khác" or "Hoàn tiền")
        const refundTotal = relevantExpenses.filter(e => e.category === 'Hoàn tiền' || e.category === 'Khác').reduce((sum, e) => sum + e.amount, 0);

        // Remaining is "Other Operating Expenses" (excluding Refund which is calculated separately for display if needed, but included in total)
        const otherTotal = totalCashOutThisMonth - (salaryTotal + fixedTotal + printTotalCombined + totalInvestment);

        const costBreakdown = [
            { name: 'Thanh toán Lương', value: salaryTotal },
            { name: 'Thanh toán Cố định', value: fixedTotal },
            { name: 'Chi phí phát sinh & Hoàn tiền', value: otherTotal },
            { name: 'Đầu tư & Mua sắm (Gồm Chụp Mẫu)', value: totalInvestment },
            { name: 'In ấn', value: printTotalCombined },
        ].filter(item => item.value > 0);

        return {
            kpis: {
                actualRevenueThisMonth,
                estimatedRevenueThisMonth: contractValueThisMonth,
                totalCostsThisMonth: totalCashOutThisMonth,
                totalIncurredCostsThisMonth: summary.totalExpense,
                costBreakdown,
                totalOutstandingAmount: summary.pendingIncome,
                totalOutstandingDebt: summary.pendingExpense,
                actualProfitThisMonth,
                withdrawalsThisMonth: withdrawalsTotal,

                openingBalance,
                closingBalance,

                // Cash vs Transfer breakdown
                revenueCash,
                revenueTransfer,
                openingCash,
                openingTransfer,
                closingCash,
                closingTransfer
            },
            revenueDetails: {
                actual: actualIncomeEvents,
                estimated: cashFlowItems.filter(i => i.type === 'income')
            },
            expenseDetails: {
                paid: [...actualExpenseEvents, ...actualPrintEvents, ...withdrawalEvents],
                incurred: cashFlowItems.filter(i => i.type === 'expense')
            },
            financialCalendarEvents
        };

    }, [cashFlowItems, summary, contracts, expenses, withdrawals, printPayments, startOfMonth, endOfMonth, balanceAdjustments, staffMap, purchaseOrders]);
};
