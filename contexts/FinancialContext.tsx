
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Expense, FixedPayment, PrintPayment, MonthlySalaryAdjustment, BalanceAdjustment, BankAccountInfo } from '../types';
import { financialApi } from '../services/api';
import { deleteStorageUrls } from '../services/uploadService';

interface FinancialContextType {
    expenses: Expense[];
    addExpense: (expense: any) => void;
    addExpensePayment: (expenseId: string, payment: any) => void;
    deleteExpense: (id: string) => void;

    fixedPayments: FixedPayment[];
    addFixedPayment: (payment: Omit<FixedPayment, 'id'>) => void;
    updateFixedPayment: (payment: FixedPayment) => void;
    deleteFixedPayment: (id: string) => void;

    withdrawals: any[];
    addWithdrawal: (withdrawal: Omit<any, 'id'>) => void;

    printPayments: PrintPayment[];
    addPrintPayment: (payment: Omit<PrintPayment, 'id'>) => void;

    printShopBank: BankAccountInfo;
    setPrintShopBank: (info: BankAccountInfo) => void;

    monthlyAdjustments: MonthlySalaryAdjustment[];
    saveMonthlyAdjustment: (staffId: number, month: string, adj: any) => void;

    balanceAdjustments: BalanceAdjustment[];
    saveBalanceAdjustment: (month: string, amount: number, reason: string, user: string, cashAmount?: number, transferAmount?: number) => void;

    manualBonusPenalties: any[];
    addManualBonusPenalty: (entry: any) => void;
    deleteManualBonusPenalty: (id: string) => void;

    isLoading: boolean;
    hasInitialized: boolean;
}

const FinancialContext = createContext<FinancialContextType | undefined>(undefined);

export const FinancialProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [hasInitialized, setHasInitialized] = useState(false);

    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [fixedPayments, setFixedPayments] = useState<FixedPayment[]>([]);
    const [withdrawals, setWithdrawals] = useState<any[]>([]);
    const [printPayments, setPrintPayments] = useState<PrintPayment[]>([]);
    const [printShopBank, setPrintShopBankState] = useState<BankAccountInfo>({ bankName: '', accountNumber: '', accountHolder: '' });
    const [monthlyAdjustments, setMonthlyAdjustments] = useState<MonthlySalaryAdjustment[]>([]);
    const [balanceAdjustments, setBalanceAdjustments] = useState<BalanceAdjustment[]>([]);
    const [manualBonusPenalties, setManualBonusPenalties] = useState<any[]>([]);

    // Load all financial data from API on mount (requires authentication)
    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (!token) {
            setIsLoading(false);
            setHasInitialized(true);
            return;
        }
        loadDataFromAPI();
    }, []);

    const loadDataFromAPI = async () => {
        setIsLoading(true);
        try {
            const [
                apiExpenses, apiFixedPayments, apiWithdrawals,
                apiPrintPayments, apiMonthlyAdj, apiBalanceAdj, apiManualBP
            ] = await Promise.all([
                financialApi.getExpenses().catch(() => []),
                financialApi.getFixedPayments().catch(() => []),
                financialApi.getWithdrawals().catch(() => []),
                financialApi.getPrintPayments().catch(() => []),
                financialApi.getMonthlyAdjustments().catch(() => []),
                financialApi.getBalanceAdjustments().catch(() => []),
                financialApi.getManualBonusPenalties().catch(() => []),
            ]);

            setExpenses(apiExpenses);
            setFixedPayments(apiFixedPayments);
            setWithdrawals(apiWithdrawals);
            setPrintPayments(apiPrintPayments);
            setMonthlyAdjustments(apiMonthlyAdj);
            setBalanceAdjustments(apiBalanceAdj);
            setManualBonusPenalties(apiManualBP);
        } catch (error) {
            console.error('[FinancialContext] Failed to load from API:', error);
        } finally {
            setIsLoading(false);
            setHasInitialized(true);
        }
    };

    // Expense CRUD — API only
    const addExpense = async (expense: any) => {
        const newExpense = { ...expense, id: expense.id || `exp-${Date.now()}` };
        try {
            const created = await financialApi.createExpense(newExpense);
            setExpenses(prev => [...prev, created]);
        } catch (error) {
            console.error('[FinancialContext] Failed to add expense:', error);
        }
    };

    const addExpensePayment = async (expenseId: string, payment: any) => {
        try {
            const updated = await financialApi.addExpensePayment(expenseId, payment);
            setExpenses(prev => prev.map(e => e.id === expenseId ? updated : e));
        } catch (error) {
            console.error('[FinancialContext] Failed to add expense payment:', error);
        }
    };

    const deleteExpense = async (id: string) => {
        const expense = expenses.find(e => e.id === id);
        try {
            await financialApi.deleteExpense(id);
            setExpenses(prev => prev.filter(e => e.id !== id));
            // Clean up proof images from Storage
            if (expense?.payments?.length) {
                await deleteStorageUrls(expense.payments.map((p: any) => p.proofImageUrl));
            }
        } catch (error) {
            console.error('[FinancialContext] Failed to delete expense:', error);
        }
    };

    // Fixed Payments — API only
    const addFixedPayment = async (p: any) => {
        try {
            const created = await financialApi.createFixedPayment(p);
            setFixedPayments(prev => [...prev, created]);
        } catch (error) {
            console.error('[FinancialContext] Failed to create fixed payment:', error);
        }
    };

    const updateFixedPayment = async (p: FixedPayment) => {
        try {
            const updated = await financialApi.updateFixedPayment(p.id, p);
            setFixedPayments(prev => prev.map(fp => fp.id === p.id ? updated : fp));
        } catch (error) {
            console.error('[FinancialContext] Failed to update fixed payment:', error);
        }
    };

    const deleteFixedPayment = async (id: string) => {
        try {
            await financialApi.deleteFixedPayment(id);
            setFixedPayments(prev => prev.filter(p => p.id !== id));
        } catch (error) {
            console.error('[FinancialContext] Failed to delete fixed payment:', error);
        }
    };

    // Withdrawals — API only
    const addWithdrawal = async (w: any) => {
        try {
            const created = await financialApi.createWithdrawal(w);
            setWithdrawals(prev => [...prev, created]);
        } catch (error) {
            console.error('[FinancialContext] Failed to create withdrawal:', error);
        }
    };

    // Print Payments — API only
    const addPrintPayment = async (p: any) => {
        try {
            const created = await financialApi.createPrintPayment(p);
            setPrintPayments(prev => [...prev, created]);
        } catch (error) {
            console.error('[FinancialContext] Failed to create print payment:', error);
        }
    };

    // Print Shop Bank — local state only (no dedicated API endpoint)
    const setPrintShopBank = (info: BankAccountInfo) => {
        setPrintShopBankState(info);
    };

    // Monthly Salary Adjustments — API only
    const saveMonthlyAdjustment = async (staffId: number, month: string, adj: any) => {
        try {
            const created = await financialApi.createMonthlyAdjustment({ staffId, month, ...adj });
            setMonthlyAdjustments(prev => {
                const index = prev.findIndex(a => a.staffId === staffId && a.month === month);
                if (index > -1) {
                    const newArr = [...prev];
                    newArr[index] = created;
                    return newArr;
                }
                return [...prev, created];
            });
        } catch (error) {
            console.error('[FinancialContext] Failed to save monthly adjustment:', error);
        }
    };

    // Balance Adjustments — API only
    const saveBalanceAdjustment = async (month: string, amount: number, reason: string, user: string, cashAmount?: number, transferAmount?: number) => {
        try {
            const newAdj = { month, amount, reason, updatedBy: user, cashAmount, transferAmount };
            const created = await financialApi.createBalanceAdjustment(newAdj);
            setBalanceAdjustments(prev => {
                const existingIdx = prev.findIndex(p => p.month === month);
                if (existingIdx > -1) {
                    const updated = [...prev];
                    updated[existingIdx] = created;
                    return updated;
                }
                return [...prev, created];
            });
        } catch (error) {
            console.error('[FinancialContext] Failed to save balance adjustment:', error);
        }
    };

    // Manual Bonus/Penalties — API only
    const addManualBonusPenalty = async (entry: any) => {
        try {
            const created = await financialApi.createManualBonusPenalty(entry);
            setManualBonusPenalties(prev => [...prev, created]);
        } catch (error) {
            console.error('[FinancialContext] Failed to add manual bonus/penalty:', error);
        }
    };

    const deleteManualBonusPenalty = async (id: string) => {
        try {
            await financialApi.deleteManualBonusPenalty(id);
            setManualBonusPenalties(prev => prev.filter(p => (p.id || p.data?.id) !== id));
        } catch (error) {
            console.error('[FinancialContext] Failed to delete manual bonus/penalty:', error);
        }
    };

    return (
        <FinancialContext.Provider value={{
            expenses, addExpense, addExpensePayment, deleteExpense,
            fixedPayments, addFixedPayment, updateFixedPayment, deleteFixedPayment,
            withdrawals, addWithdrawal,
            printPayments, addPrintPayment,
            printShopBank, setPrintShopBank,
            monthlyAdjustments, saveMonthlyAdjustment,
            balanceAdjustments, saveBalanceAdjustment,
            manualBonusPenalties, addManualBonusPenalty, deleteManualBonusPenalty,
            isLoading,
            hasInitialized
        }}>
            {children}
        </FinancialContext.Provider>
    );
};

export const useFinancialContext = () => {
    const context = useContext(FinancialContext);
    if (!context) throw new Error("useFinancialContext must be used within FinancialProvider");
    return context;
};
