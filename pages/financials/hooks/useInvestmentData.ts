
import { useMemo } from 'react';
import { useContracts, useInventory } from '../../../contexts/AppContext';
import { FilterState } from '../components/DateRangeFilter';

interface UseInvestmentDataProps {
    filter: FilterState;
}

export const useInvestmentData = ({ filter }: UseInvestmentDataProps) => {
    const { expenses, contracts, printPayments } = useContracts();
    const { purchaseOrders } = useInventory();

    return useMemo(() => {
        // --- 1. Define Time Ranges ---
        const getRange = (type: string, year: number, month?: number, quarter?: number, offset: number = 0): { start: Date, end: Date } => {
            let start, end;

            if (type === 'month') {
                // Offset by months
                const d = new Date(year, (month || 0) + offset, 1);
                start = new Date(d.getFullYear(), d.getMonth(), 1);
                end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
            } else if (type === 'quarter') {
                // Offset by quarters (3 months)
                const targetQ = (quarter || 1) + offset;
                // Calculate actual year/quarter (handling overflow/underflow)
                // Math: (targetQ - 1) div 4 = year offset. (targetQ - 1) mod 4 + 1 = visual quarter.
                // Simpler: Just count months. Q1=0,3, Q2=3,6...
                const baseMonth = ((quarter || 1) - 1) * 3;
                const d = new Date(year, baseMonth + (offset * 3), 1);

                // Now d matches the start month of the offset quarter
                start = new Date(d.getFullYear(), d.getMonth(), 1);
                end = new Date(d.getFullYear(), d.getMonth() + 3, 0);

            } else if (type === 'year') {
                const targetYear = year + offset;
                start = new Date(targetYear, 0, 1);
                end = new Date(targetYear, 11, 31);
            } else {
                // Custom or Fallback
                start = new Date();
                end = new Date();
            }

            // Set times
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
            return { start, end };
        };

        let rangeCurrent: { start: Date, end: Date };
        let rangePrev: { start: Date, end: Date } | null = null;
        let rangePrevPrev: { start: Date, end: Date } | null = null;

        if (filter.type === 'custom') {
            rangeCurrent = {
                start: filter.startDate || new Date(),
                end: filter.endDate || new Date()
            };
            // Disable Budget Logic for Custom Range
            rangePrev = null;
        } else {
            rangeCurrent = getRange(filter.type, filter.year, filter.month, filter.quarter, 0);
            rangePrev = getRange(filter.type, filter.year, filter.month, filter.quarter, -1);
            rangePrevPrev = getRange(filter.type, filter.year, filter.month, filter.quarter, -2);
        }

        // --- 2. Helper: Calculate Profit (CASH BASIS - Actual Money In/Out) ---
        const calculateProfit = (start: Date, end: Date): number => {
            // A. Income (Actual Cash Received from Contracts)
            const income = contracts.reduce((sum, c) => {
                const contractPayments = c.paymentHistory || [];
                const periodPayments = contractPayments.filter(p => {
                    if (!p.date) return false;
                    const d = new Date(p.date);
                    return !isNaN(d.getTime()) && d >= start && d <= end;
                });
                return sum + periodPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
            }, 0);

            // B. Expense (Actual Cash Paid for Expenses)
            const expenseTotal = expenses.reduce((sum, e) => {
                let eAmount = 0;
                if (e.payments && e.payments.length > 0) {
                    e.payments.forEach(p => {
                        const d = new Date(p.date);
                        if (!isNaN(d.getTime()) && d >= start && d <= end) {
                            eAmount += (Number(p.amount) || 0);
                        }
                    });
                } else if ((e.paidAmount || 0) > 0) {
                    const d = new Date(e.date);
                    if (!isNaN(d.getTime()) && d >= start && d <= end) {
                        eAmount += (Number(e.paidAmount) || 0);
                    }
                }
                return sum + eAmount;
            }, 0);

            // C. Print Payments
            const printTotal = printPayments.reduce((sum, p) => {
                const d = new Date(p.date);
                if (!isNaN(d.getTime()) && d >= start && d <= end) {
                    return sum + (Number(p.amount) || 0);
                }
                return sum;
            }, 0);

            return income - (expenseTotal + printTotal);
        };

        // --- 3. Helper: Calculate Unpaid Debt (Obligations from Prev Period) ---
        const calculateDebt = (start: Date, end: Date): number => {
            const poDebt = purchaseOrders.reduce((sum, po) => {
                const d = new Date(po.orderDate);
                if (d >= start && d <= end && po.status !== 'Đã hủy') {
                    // NEW: Sum all items
                    const total = po.items.reduce((itemSum, item) =>
                        itemSum + (item.price * item.variants.reduce((vs, v) => vs + v.quantity, 0)), 0
                    );

                    const paid = po.deposit + (po.finalPayment || 0);
                    return sum + Math.max(0, total - paid);
                }
                return sum;
            }, 0);

            const expDebt = expenses.reduce((sum, e) => {
                const d = new Date(e.date);
                if (d >= start && d <= end && e.sourceType !== 'PurchaseOrder') {
                    return sum + e.remainingAmount;
                }
                return sum;
            }, 0);

            return poDebt + expDebt;
        };

        // --- 4. Calculate Investment Spending (Actuals) ---
        // Categories considered Investment:
        const investmentCategories = ['Đầu tư', 'Chụp mẫu', 'Thiết bị', 'Vật tư'];

        const getInvestmentSpent = (start: Date, end: Date): number => {
            let total = 0;
            expenses.forEach(e => {
                if (!investmentCategories.includes(e.category)) return;

                if (e.payments && e.payments.length > 0) {
                    e.payments.forEach(p => {
                        const d = new Date(p.date);
                        if (!isNaN(d.getTime()) && d >= start && d <= end) {
                            total += (Number(p.amount) || 0);
                        }
                    });
                } else if ((e.paidAmount || 0) > 0) {
                    const d = new Date(e.date);
                    if (!isNaN(d.getTime()) && d >= start && d <= end) {
                        total += (Number(e.paidAmount) || 0);
                    }
                }
            });
            return total;
        };

        const investmentCostThisMonth = getInvestmentSpent(rangeCurrent.start, rangeCurrent.end);

        // --- 5. Budget Logic (Rolling) ---
        let profitPrevMonth = 0;
        let debtPrevMonth = 0;
        let adjustedProfitPrevMonth = 0;
        let baseBudgetThisMonth = 0;
        let budgetPrevMonth = 0;
        let investmentCostPrevMonth = 0;
        let carryOverAmount = 0;
        let finalBudgetThisMonth = 0;
        let isBudgetExceeded = false;

        let hasBudget = false; // Flag to tell UI whether to show calculator

        if (rangePrev && rangePrevPrev) {
            hasBudget = true;
            investmentCostPrevMonth = getInvestmentSpent(rangePrev.start, rangePrev.end);

            profitPrevMonth = calculateProfit(rangePrev.start, rangePrev.end);
            debtPrevMonth = calculateDebt(rangePrev.start, rangePrev.end);
            adjustedProfitPrevMonth = profitPrevMonth - debtPrevMonth;

            const profitPrevPrevMonth = calculateProfit(rangePrevPrev.start, rangePrevPrev.end);
            const debtPrevPrevMonth = calculateDebt(rangePrevPrev.start, rangePrevPrev.end);
            const adjustedProfitPrevPrevMonth = profitPrevPrevMonth - debtPrevPrevMonth;

            // Base Budget = 20% of Adjusted Profit (if positive, else 0)
            baseBudgetThisMonth = adjustedProfitPrevMonth > 0 ? (adjustedProfitPrevMonth * 0.2) : 0;
            budgetPrevMonth = adjustedProfitPrevPrevMonth > 0 ? (adjustedProfitPrevPrevMonth * 0.2) : 0;

            // Carry Over = Previous Budget - Previous Spent
            carryOverAmount = budgetPrevMonth - investmentCostPrevMonth;

            finalBudgetThisMonth = baseBudgetThisMonth + carryOverAmount;
            isBudgetExceeded = investmentCostThisMonth > finalBudgetThisMonth;
        }

        // --- 6. Detailed List for UI ---
        const poIds = new Set(purchaseOrders.map(p => p.id));

        const investmentDetails = expenses
            .filter(e => {
                if (!investmentCategories.includes(e.category)) return false;
                if (e.sourceType === 'PurchaseOrder' && e.sourceId && !poIds.has(e.sourceId)) return false;
                return true;
            })
            .flatMap(e => {
                // Breakdown sub-payments
                if (e.payments && e.payments.length > 0) {
                    return e.payments
                        .filter(p => {
                            const d = new Date(p.date);
                            return d >= rangeCurrent.start && d <= rangeCurrent.end;
                        })
                        .map(p => ({
                            date: p.date,
                            description: p.notes || e.description,
                            amount: p.amount,
                            category: e.category as any
                        }));
                } else if ((e.paidAmount || 0) > 0) {
                    const d = new Date(e.date);
                    if (d >= rangeCurrent.start && d <= rangeCurrent.end) {
                        return [{
                            date: e.date,
                            description: e.description,
                            amount: e.paidAmount,
                            category: e.category as any
                        }];
                    }
                }
                return [];
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return {
            currentRange: rangeCurrent, // return actual dates for UI
            hasBudget,
            investmentCostThisMonth,
            profitPrevMonth,
            debtPrevMonth,
            adjustedProfitPrevMonth,
            baseBudgetThisMonth,
            budgetPrevMonth,
            investmentCostPrevMonth,
            carryOverAmount,
            finalBudgetThisMonth,
            isBudgetExceeded,
            investmentDetails
        };
    }, [expenses, contracts, printPayments, purchaseOrders, filter]);
};
