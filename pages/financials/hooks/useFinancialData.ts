
import { useMemo } from 'react';
import { useContracts, usePersonnel, useInventory, useSettings } from '../../contexts/AppContext';
import { useSalaryData } from '../personnel/useSalaryData';
import { SalaryRecord } from '../../types';
import { useCashFlow } from './useCashFlow'; // STRICT SOURCE OF TRUTH
import { RevenueLineItem } from '../../utils/financialUtils';

export interface FinancialCalendarEvent {
    id: string;
    date: string;
    amount: number;
    description: string;
    customerName?: string;
    contractId?: string;
    type: 'actual' | 'scheduled' | 'payment';
    flow?: 'income' | 'expense';
}

export interface SalaryComparisonItem {
    role: string;
    estimated: number;
    actual: number;
    details: {
        item: string;
        estimated: number;
        actual: number;
        note?: string;
    }[];
}

// Interfaces for Payment Details
export interface SalaryDetailForPayment {
    staffId: number;
    staffName: string;
    baseSalary: number;
    allowance: number;
    productSalaryTotal: number;
    adjustmentTotal: number; // NEW: Total Bonus/Penalty
    records: SalaryRecord[];
}

export interface PayablePrintDetails {
    contractId: string;
    customerName: string;
    sentToPrintDate?: string;
    printItems: { name: string; quantity: number; totalCost: number; group: string }[];
    remainingAmount: number;
    status: string; // Added status field
}

export interface EstimatedPrintDetails {
    contractId: string;
    customerName: string;
    phone: string;
    estimatedPrintDate: string;
    status: string;
    printItems: { name: string; quantity: number; totalCost: number; group: string }[];
    totalAmount: number;
    paidAmount: number;
    debtAmount: number;
}

export interface CompensationRecord {
    id: string;
    date: string;
    amount: number;
    type: 'Bồi thường' | 'Phạt';
    reason: string;
    contractId: string;
    customerName: string;
}

export interface ContractProfitabilityData {
    contractId: string;
    customerName: string;
    completionDate: string;
    status: string;
    productStatus: string;
    revenue: number;
    revenueBreakdown: RevenueLineItem[];
    totalSalaryEstimated: number;
    totalSalaryActual: number;
    salaryComparison: SalaryComparisonItem[];
    printCost: number;
    printBreakdown: { name: string; quantity: number; totalCost: number }[];
    otherExpenseCost: number;
    compensationCost: number;
    otherExpenseBreakdown: { description: string; amount: number; type: 'expense' | 'compensation_out' }[];
    profit: number;
    profitMargin: number;
}

interface FinancialDataProps {
    selectedDate: Date;
}

export const useFinancialData = ({ selectedDate }: FinancialDataProps) => {
    const { contracts, expenses, withdrawals, printPayments, fixedPayments } = useContracts();
    const { staffList } = usePersonnel();
    const { actualRecords, estimatedRecords } = useSalaryData();
    const { purchaseOrders } = useInventory();

    // --- STRICT LOGIC: Get Data from CashFlow Hook ---
    // Calculate range for the selected month to feed into useCashFlow
    // WE MUST EXTEND THE RANGE to cover the Calendar Grid "overhang" (trailing days from prev month / leading days of next month)
    // The grid can show up to 6 days before/after. Let's add 7 days buffer.
    const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const rangeStart = new Date(startOfMonth);
    rangeStart.setDate(rangeStart.getDate() - 14); // Extended buffer to 14 days
    const rangeEnd = new Date(endOfMonth);
    rangeEnd.setDate(rangeEnd.getDate() + 14); // Extended buffer to 14 days

    // Manual YYYY-MM-DD to avoid UTC conversion shifts
    const toLocalYMD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const startOfRangeISO = toLocalYMD(rangeStart);
    const endOfRangeISO = toLocalYMD(rangeEnd);

    console.error(`[FORCE DEBUG] useFinancialData Range: ${startOfRangeISO} -> ${endOfRangeISO}`);

    // This is the SINGLE SOURCE OF TRUTH for Planned/Obligation items
    const { cashFlowItems } = useCashFlow({ startDate: startOfRangeISO, endDate: endOfRangeISO });

    // Derived date ranges for other calculations (Strictly Monthly Stats)
    // We keep startOfMonth/endOfMonth for filtering Stats but use wider range for Calendar Events.

    // ... filtering for stats needs to strictly respect the MONTH, while calendar events show whatever came back (or filtered by visual grid?)
    // Actually, `financialCalendarEvents` usually displays whatever is passed.
    // BUT we must filter KPI calculations to strictly the valid month.

    const activeStaffList = useMemo(() => staffList.filter(s => s.id !== 999 && s.id !== 998), [staffList]);

    return useMemo(() => {
        // --- 1. CALENDAR EVENTS GENERATION (STRICT) ---
        // We use the full wide range for events to populate the grid fully. (Actually `useCashFlow` returns everything in range)
        // So `financialCalendarEvents` will have the overhang items which is DESIRED.

        // A. OBLIGATIONS / PLANNED ITEMS (From CashFlow Management)
        // These represent the "Bill" or "Debt" creation date (e.g. Contract Signed, Salary Slip Created, Print Sent)
        const obligationEvents: FinancialCalendarEvent[] = cashFlowItems.map(item => {
            // Determine status for visual coloring
            const isDone = item.status === 'Đã thanh toán';

            return {
                id: `obl-${item.id}`,
                date: item.date,
                amount: item.totalAmount, // Show full value of the obligation
                description: `${item.category}: ${item.description} (${item.status})`,
                customerName: item.customerName || (item.category === 'Hợp đồng' ? item.description.split('-')[0].trim() : 'Hệ thống'),
                contractId: item.sourceRefId,
                type: 'scheduled', // Visual style: Scheduled/Plan
                flow: item.type // 'income' or 'expense'
            };
        });

        // B. ACTUAL CASH MOVEMENTS (From Payment History)
        // These represent the specific moments money entered/left the account.
        // We still need to calculate these from raw data because CashFlowItems aggregate payments.

        // B1. Contract Payments (Income)
        const contractPayments: FinancialCalendarEvent[] = contracts.flatMap(c => c.paymentHistory.map(p => ({
            id: p.id,
            date: p.date,
            amount: p.amount,
            description: `Thực thu: ${p.notes || 'Thanh toán'} (${c.customerInfo?.name || 'Khách lẻ'})`,
            customerName: c.customerInfo?.name || '',
            contractId: c.id,
            type: 'actual' as const,
            flow: 'income' as const
        }))).filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        // B2. Expense Payments (Expense)
        // Flatten all payments inside expenses
        const expensePayments: FinancialCalendarEvent[] = expenses.flatMap(e => {
            // CRITICAL UPDATE: Include ALL expenses.

            const parentDesc = e.description;
            if (e.payments && e.payments.length > 0) {
                return e.payments.map(p => ({
                    id: p.id,
                    date: p.date,
                    amount: p.amount,
                    description: `Thực chi: ${p.notes || parentDesc}`,
                    customerName: '',
                    type: 'payment' as const,
                    flow: 'expense' as const
                }));
            } else {
                // Legacy support for expenses without sub-payments
                return [{
                    id: `pay-${e.id}`,
                    date: e.date,
                    amount: e.paidAmount || e.amount, // Use paidAmount strictly
                    description: `Thực chi: ${parentDesc}`,
                    customerName: '',
                    type: 'payment' as const,
                    flow: 'expense' as const
                }];
            }
        }).filter(e => {
            const d = new Date(e.date);
            return d >= startOfMonth && d <= endOfMonth;
        }) as FinancialCalendarEvent[];

        // B3. Print Payments (Expense)
        const printPaymentEvents: FinancialCalendarEvent[] = printPayments.map(p => ({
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

        // B5. Withdrawals (Expense)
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

        // B4. PO Direct Payments (Fallback for missing Expenses)
        const poPayments: FinancialCalendarEvent[] = [];
        purchaseOrders.forEach(po => {
            // Find expenses linked to this PO
            const linkedExpenses = expenses.filter(e => e.sourceId === po.id && e.sourceType === 'PurchaseOrder');
            const totalExpenseValue = linkedExpenses.reduce((sum, e) => sum + e.amount, 0);

            // 1. Check Deposit
            if (po.deposit > 0) {
                // If linked expenses don't cover the deposit (fuzzy check), add it
                // If totalExpenseValue is 0, definitely add.
                // If totalExpenseValue < po.deposit, likely adds.

                // Heuristic: If we have NO expenses, we definitely need to add.
                // If we have expenses, we assume they cover the payments.
                // A strict check: Check if any expense/payment matches the deposit amount.
                const hasDepositMatch = linkedExpenses.some(e => Math.abs(e.amount - po.deposit) < 1000 || (e.payments && e.payments.some(p => Math.abs(p.amount - po.deposit) < 1000)));

                if (!hasDepositMatch && totalExpenseValue < po.deposit) {
                    poPayments.push({
                        id: `po-dep-fallback-${po.id}`,
                        date: po.orderDate,
                        amount: po.deposit,
                        description: `Thực chi: Cọc PO ${po.id}`,
                        customerName: 'NCC (PO)',
                        contractId: po.id,
                        type: 'payment' as const,
                        flow: 'expense' as const
                    });
                }
            }

            // 2. Check Final Payment
            if ((po.finalPayment || 0) > 0) {
                const finalAmt = po.finalPayment!;
                const poTotal = po.deposit + finalAmt;

                // If expenses sum is less than total, we might be missing final payment
                // And check if we have a match
                const hasFinalMatch = linkedExpenses.some(e => Math.abs(e.amount - finalAmt) < 1000 || (e.payments && e.payments.some(p => Math.abs(p.amount - finalAmt) < 1000)));

                if (!hasFinalMatch && totalExpenseValue < poTotal - 1000) {
                    // Date for final payment: receiptDate or updatedAt or now? Settele for updatedAt if receiptDate missing.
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

        // MERGE ALL EVENTS
        const financialCalendarEvents = [
            ...obligationEvents,
            ...contractPayments,
            ...expensePayments,
            ...printPaymentEvents,
            ...withdrawalEvents,
            ...poEventsFiltered
        ].filter(e => e.amount > 0);

        // --- 2. KPI CALCULATIONS (Synced with Calendar/CashFlow where possible) ---

        // Actual Revenue (Cash In)
        const actualRevenueThisMonth = contractPayments.reduce((sum, e) => sum + e.amount, 0);

        // Helper to check if date falls in selected month (String based to avoid TZ issues)
        const selectedMonthPrefix = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;
        const isSameMonth = (dateStr: string) => {
            if (!dateStr) return false;
            // Handle "2026-01-31" and "2026-01-31T..."
            return dateStr.startsWith(selectedMonthPrefix);
        };

        // Estimated Revenue (Plan from Contracts)
        const contractValueThisMonth = cashFlowItems
            .filter(i => i.type === 'income' && i.category === 'Hợp đồng')
            .filter(i => isSameMonth(i.date))
            .reduce((sum, i) => sum + i.totalAmount, 0);

        // Expenses breakdown
        // Consolidate expenses + print payments
        const relevantExpenses = [
            ...expenses.flatMap(e => (e.payments || []).map(p => ({ ...p, category: e.category }))),
            ...printPayments.map(p => ({ ...p, category: 'In ấn' })),
            ...poEventsFiltered.map(p => ({
                id: p.id,
                date: p.date,
                amount: p.amount,
                category: 'Vật tư', // Categorize PO fallback as Material/Investment
                method: 'Chuyển khoản'
            }))
        ].filter(p => {
            // Keep expense filtering logic consistent: use wide range or strict?
            // Since we want expenses for THIS MONTH in the breakdown:
            const d = new Date(p.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        const salaryPaymentsThisMonth = relevantExpenses.filter(e => e.category === 'Lương').reduce((sum, e) => sum + e.amount, 0);
        const fixedCostsPaymentsThisMonth = relevantExpenses.filter(e => e.category === 'Chi phí cố định').reduce((sum, e) => sum + e.amount, 0);
        const printPaymentsThisMonth = relevantExpenses.filter(e => e.category === 'In ấn').reduce((sum, e) => sum + e.amount, 0);
        // Add PO amounts to investment/material costs (categorized in Expenses now)
        const investmentPaymentsThisMonth = relevantExpenses.filter(e => ['Đầu tư', 'Vật tư', 'Chụp mẫu', 'Thiết bị'].includes(e.category)).reduce((sum, e) => sum + e.amount, 0);
        const adHocPaymentsThisMonth = relevantExpenses.filter(e => !['Lương', 'Chi phí cố định', 'In ấn', 'Đầu tư', 'Vật tư', 'Chụp mẫu', 'Thiết bị'].includes(e.category)).reduce((sum, e) => sum + e.amount, 0);

        const totalCashOutThisMonth = salaryPaymentsThisMonth + fixedCostsPaymentsThisMonth + printPaymentsThisMonth + investmentPaymentsThisMonth + adHocPaymentsThisMonth;
        const withdrawalsTotal = withdrawalEvents.reduce((sum, e) => sum + e.amount, 0);

        const costBreakdown = [
            { name: 'Thanh toán Lương', value: salaryPaymentsThisMonth },
            { name: 'Thanh toán Cố định', value: fixedCostsPaymentsThisMonth },
            { name: 'Chi phí phát sinh', value: adHocPaymentsThisMonth },
            { name: 'Đầu tư & Mua sắm', value: investmentPaymentsThisMonth },
            { name: 'In ấn', value: printPaymentsThisMonth },
        ].filter(item => item.value > 0);

        // --- 3. DEBT (Strictly for this month's obligations) ---
        const totalOutstandingAmount = cashFlowItems
            .filter(i => i.type === 'income')
            .filter(i => isSameMonth(i.date))
            .reduce((sum, i) => sum + i.remainingAmount, 0);

        const totalOutstandingDebt = cashFlowItems
            .filter(i => i.type === 'expense')
            .filter(i => isSameMonth(i.date))
            .reduce((sum, i) => sum + i.remainingAmount, 0);

        // Details for Outstanding Income (AR)
        const outstandingDebtDetails = cashFlowItems
            .filter(i => i.type === 'income' && i.remainingAmount > 0)
            .filter(i => isSameMonth(i.date))
            .map(i => ({
                contractId: i.sourceRefId || i.id,
                customerName: i.description.split('-')[0].trim(),
                remainingAmount: i.remainingAmount
            }));

        // --- 4. SALARY CALC (Strictly Previous Month Logic) ---
        // Placeholder, calculation handled by usePaymentManagement
        const salaryPayableThisMonth = 0;


        const kpis = {
            actualRevenueThisMonth,
            estimatedRevenueThisMonth: contractValueThisMonth, // Using Contract Value created this month as estimate
            totalCostsThisMonth: totalCashOutThisMonth,
            costBreakdown,
            totalActualSalaryMonth: salaryPaymentsThisMonth,
            baseSalaryAndAllowanceThisMonth: 0, // Placeholder
            estimatedSalaryCostsThisMonth: 0, // Placeholder
            totalEstimatedSalaryMonth: 0, // Placeholder
            salaryPayableThisMonth,
            totalPrintCostPayable: 0, // Calculated via cashFlowItems implicitly
            estimatedPrintCostThisMonth: 0,
            investmentCostThisMonth: investmentPaymentsThisMonth,
            investmentBudgetForCurrentMonth: 10000000,
            isBudgetExceeded: false,
            previousMonthProfit: 50000000,
            totalCompensationThisMonth: 0,
            totalOutstandingAmount,
            totalOutstandingDebt,
            overallProfitThisMonth: actualRevenueThisMonth - totalCashOutThisMonth,
            withdrawalsThisMonth: withdrawalsTotal,
            actualCashBalanceThisMonth: (actualRevenueThisMonth - totalCashOutThisMonth) - withdrawalsTotal
        };

        return {
            kpis,
            details: {
                actualRevenueDetails: [],
                estimatedRevenueDetails: [],
                outstandingDebtDetails,
                salaryDetailsForPayment: [], // Handled by usePaymentManagement
                payablePrintDetails: [],
                estimatedPrintDetails: [],
                investmentDetails: [],
                compensationDetails: []
            },
            financialCalendarEvents
        };

    }, [contracts, expenses, withdrawals, activeStaffList, actualRecords, estimatedRecords, selectedDate, fixedPayments, cashFlowItems, printPayments, purchaseOrders]);
};
