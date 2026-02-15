
import { useMemo } from 'react';
import { useContracts, usePersonnel, useInventory, useSettings } from '../../contexts/AppContext';
import { useSalaryData } from '../personnel/useSalaryData';
import { SalaryRecord } from '../../types';
import { useCashFlow } from './useCashFlow'; // STRICT SOURCE OF TRUTH
import { RevenueLineItem } from '../../types';

export interface FinancialCalendarEvent {
    id: string;
    date: string;
    amount: number;
    description: string;
    customerName?: string;
    contractId?: string;
    type: 'actual' | 'scheduled' | 'payment' | 'payment-milestone';
    status?: 'done' | 'pending' | 'overdue' | 'partial';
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
    comboRevenue: number;     // Added
    incurredRevenue: number;  // Added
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
    const startOfMonthISO = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonthISO = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).toISOString().split('T')[0];

    // This is the SINGLE SOURCE OF TRUTH for Planned/Obligation items
    const { cashFlowItems } = useCashFlow({ startDate: startOfMonthISO, endDate: endOfMonthISO });

    // Derived date ranges for other calculations
    const startOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    const activeStaffList = useMemo(() => staffList.filter(s => s.id !== 999 && s.id !== 998), [staffList]);

    return useMemo(() => {
        // --- 1. CALENDAR EVENTS GENERATION (STRICT) ---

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
            description: `Thực thu: ${p.notes || 'Thanh toán'} (${c.customerInfo.name})`,
            customerName: c.customerInfo.name,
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

        // C. PAYMENT MILESTONES (From Contract Schedule)
        const paymentMilestones: FinancialCalendarEvent[] = contracts.flatMap(c => {
            // Only process active or completed contracts
            if (c.status === 'Đã hủy') return [];

            const totalPaid = c.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
            let runningTarget = 0;
            const todayStr = new Date().toISOString().split('T')[0];

            return (c.paymentSchedule || []).map((inst, idx) => {
                if (!inst.date) return null;

                runningTarget += inst.amount;
                let status: 'done' | 'pending' | 'overdue' | 'partial' = 'pending';

                if (totalPaid >= runningTarget) {
                    status = 'done';
                } else if (totalPaid >= (runningTarget - inst.amount)) {
                    // Logic: If partially paid into this step. 
                    // Example: Target 2M (cumul). Previous was 1M. Paid 1.5M.
                    // This step needs 1M (running 2M). Paid > 1M.
                    // Actually, let's keep it simple. If totalPaid is enough to cover previous steps but not this one fully = partial.
                    // If totalPaid covers this fully = done.
                    // If totalPaid < (runningTarget - inst.amount) = this step hasn't been touched = pending.
                    status = 'partial';
                } else {
                    // Not touched yet
                    if (inst.date < todayStr) status = 'overdue';
                    else status = 'pending';
                }

                return {
                    id: `milestone-${c.id}-${idx}`,
                    date: inst.date,
                    amount: inst.amount,
                    description: `Mục tiêu: ${inst.name}`,
                    customerName: c.customerInfo.name,
                    contractId: c.id,
                    type: 'payment-milestone' as const,
                    status: status,
                    flow: 'income' as const
                };
            }).filter((e): e is FinancialCalendarEvent => e !== null);
        }).filter(e => {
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
            ...paymentMilestones, // ADDED
        ].filter(e => e.amount > 0);

        // --- 2. KPI CALCULATIONS (Synced with Calendar/CashFlow where possible) ---

        // Actual Revenue (Cash In)
        const actualRevenueThisMonth = contractPayments.reduce((sum, e) => sum + e.amount, 0);

        // Estimated Revenue (Plan from Contracts)
        const contractValueThisMonth = cashFlowItems
            .filter(i => i.type === 'income' && i.category === 'Hợp đồng')
            .reduce((sum, i) => sum + i.totalAmount, 0);

        // Expenses breakdown
        // Consolidate expenses + print payments
        const relevantExpenses = [
            ...expenses.flatMap(e => (e.payments || []).map(p => ({ ...p, category: e.category }))),
            ...printPayments.map(p => ({ ...p, category: 'In ấn' }))
        ].filter(p => {
            const d = new Date(p.date);
            return d >= startOfMonth && d <= endOfMonth;
        });

        const salaryPaymentsThisMonth = relevantExpenses.filter(e => e.category === 'Lương').reduce((sum, e) => sum + e.amount, 0);
        const fixedCostsPaymentsThisMonth = relevantExpenses.filter(e => e.category === 'Chi phí cố định').reduce((sum, e) => sum + e.amount, 0);
        const printPaymentsThisMonth = relevantExpenses.filter(e => e.category === 'In ấn').reduce((sum, e) => sum + e.amount, 0);
        // Add PO amounts to investment/material costs (categorized in Expenses now)
        const investmentPaymentsThisMonth = relevantExpenses.filter(e => ['Đầu tư', 'Vật tư', 'Chụp mẫu', 'Thiết bị'].includes(e.category)).reduce((sum, e) => sum + e.amount, 0);
        const adHocPaymentsThisMonth = relevantExpenses.filter(e => !['Lương', 'Chi phí cố định', 'In ấn', 'Đầu tư', 'Vật tư', 'Chụp mẫu', 'Thiết bị'].includes(e.category)).reduce((sum, e) => sum +