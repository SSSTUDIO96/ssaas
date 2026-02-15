
import { useState } from 'react';
import { getVietnamToday } from '../../../utils/dateUtils';
import { useFinancialOverview } from './useFinancialOverview';

export type DashboardModalType = 'revenue' | 'cost_breakdown' | 'cash_flow' | 'balance' | null;

export const useFinancialDashboard = () => {
    // --- State ---
    const [currentDate, setCurrentDate] = useState<Date>(getVietnamToday());
    const [activeModal, setActiveModal] = useState<DashboardModalType>(null);

    // --- Data Fetching ---
    const { kpis, financialCalendarEvents, revenueDetails } = useFinancialOverview({ selectedDate: currentDate });

    // --- Handlers ---
    const handleDateChange = (date: Date) => {
        setCurrentDate(date);
    };

    const openModal = (type: DashboardModalType) => {
        setActiveModal(type);
    };

    const closeModal = () => {
        setActiveModal(null);
    };

    // --- Derived Data for UI ---
    const monthLabel = `(Tháng ${currentDate.getMonth() + 1})`;

    return {
        // State
        currentDate,
        activeModal,
        
        // Data
        kpis,
        revenueDetails, // Export detailed list
        financialCalendarEvents,
        monthLabel,

        // Actions
        handleDateChange,
        openModal,
        closeModal
    };
};
