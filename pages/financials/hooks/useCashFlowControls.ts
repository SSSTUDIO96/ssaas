
import { useState, useMemo } from 'react';
import { getVietnamToday } from '../../../utils/dateUtils';
import { CashFlowItem, useCashFlow } from './useCashFlow';
import { Staff } from '../../../types';

interface UseCashFlowControlsProps {
    user: Staff | null;
    isManager: boolean;
}

export const useCashFlowControls = ({ user, isManager }: UseCashFlowControlsProps) => {
    // --- Date State ---
    const today = getVietnamToday();
    const [dateFilterMode, setDateFilterMode] = useState<'month' | 'year' | 'range'>('month');
    const [selectedMonth, setSelectedMonth] = useState(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`);
    const [selectedYear, setSelectedYear] = useState(String(today.getFullYear()));
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // --- Filter State ---
    const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
    const [filterStatus, setFilterStatus] = useState<'all' | 'debt' | 'paid'>('all');
    const [searchTerm, setSearchTerm] = useState('');

    // --- Calculate Effective Date Range ---
    const effectiveDateRange = useMemo(() => {
        let start = '';
        let end = '';
        
        if (dateFilterMode === 'month') {
            const [y, m] = selectedMonth.split('-').map(Number);
            start = new Date(y, m - 1, 1).toISOString().split('T')[0];
            end = new Date(y, m, 0).toISOString().split('T')[0];
        } else if (dateFilterMode === 'year') {
            const y = Number(selectedYear);
            start = `${y}-01-01`;
            end = `${y}-12-31`;
        } else {
             start = startDate;
             end = endDate;
        }
        return { startDate: start, endDate: end };
    }, [dateFilterMode, selectedMonth, selectedYear, startDate, endDate]);

    // --- Fetch Data ---
    const { cashFlowItems, cashFlowSources } = useCashFlow(effectiveDateRange);

    // --- Apply Filters ---
    const filteredItems = useMemo(() => {
        return cashFlowItems.filter(item => {
            // Permission Filter: Non-managers only see items they paid/own
            if (!isManager && user) {
                if (item.payerId !== user.id) return false;
            }

            if (filterType !== 'all' && item.type !== filterType) return false;
            
            if (filterStatus === 'debt') {
                if (item.remainingAmount <= 0) return false;
            } else if (filterStatus === 'paid') {
                if (item.remainingAmount > 0) return false;
            }
    
            if (searchTerm) {
                const lowerTerm = searchTerm.toLowerCase();
                return item.description.toLowerCase().includes(lowerTerm) || 
                       item.category.toLowerCase().includes(lowerTerm) ||
                       (item.sourceRefId && item.sourceRefId.toLowerCase().includes(lowerTerm));
            }
            return true;
        });
    }, [cashFlowItems, filterType, filterStatus, searchTerm, isManager, user]);

    const filteredSources = useMemo(() => {
        return cashFlowSources.filter(item => {
             // Permission Filter
             if (!isManager && user) {
                 if (item.payerId !== user.id) return false;
             }

             if (filterType !== 'all' && item.type !== filterType) return false;
            
             if (filterStatus === 'debt') {
                if (item.remainingValue <= 0) return false;
            } else if (filterStatus === 'paid') {
                if (item.remainingValue > 0) return false;
            }

            if (searchTerm) {
                const lowerTerm = searchTerm.toLowerCase();
                return item.name.toLowerCase().includes(lowerTerm) || 
                       item.category.toLowerCase().includes(lowerTerm) ||
                       item.id.toLowerCase().includes(lowerTerm);
            }
            return true;
        });
    }, [cashFlowSources, filterType, filterStatus, searchTerm, isManager, user]);

    // Re-calculate summary based on filtered items (Permissions applied)
    const summary = useMemo(() => {
        return filteredItems.reduce((acc, item) => {
            if (item.type === 'income') {
                acc.totalIncome += item.totalAmount;
                acc.actualIncome += item.paidAmount;
                acc.pendingIncome += item.remainingAmount;
            } else {
                acc.totalExpense += item.totalAmount;
                acc.actualExpense += item.paidAmount; 
                acc.pendingExpense += item.remainingAmount;
            }
            return acc;
        }, {
            totalIncome: 0, actualIncome: 0, pendingIncome: 0,
            totalExpense: 0, actualExpense: 0, pendingExpense: 0
        });
    }, [filteredItems]);

    return {
        // Date Controls
        dateFilterMode, setDateFilterMode,
        selectedMonth, setSelectedMonth,
        selectedYear, setSelectedYear,
        startDate, setStartDate,
        endDate, setEndDate,
        
        // Filter Controls
        filterType, setFilterType,
        filterStatus, setFilterStatus,
        searchTerm, setSearchTerm,
        
        // Data
        items: filteredItems,
        sources: filteredSources, // Return filtered sources
        summary
    };
};
