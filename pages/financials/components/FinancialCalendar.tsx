
import React, { useState, useMemo } from 'react';
import { FinancialCalendarEvent } from '../useFinancialData';
import { getVietnamToday, toLocalDateString } from '../../../utils/dateUtils';
import { useContracts } from '../../../contexts/AppContext'; // Import contracts context
import { formatContractDisplayId } from '../../../utils/textUtils'; // Import helper

// MODAL HIỂN THỊ CHI TIẾT NGÀY (Căn giữa màn hình)
const DailyPopover: React.FC<{
    data: { events: FinancialCalendarEvent[]; date: Date };
    onClose: () => void;
    onEventClick: (event: FinancialCalendarEvent) => void;
}> = ({ data, onClose, onEventClick }) => {
    // Get contracts to format IDs
    const { contracts } = useContracts();

    const getDisplayInfo = (event: FinancialCalendarEvent) => {
        let displayId = event.contractId;
        if (event.contractId && event.contractId.includes('.')) { // Simple check if it looks like a contract ID
            const contract = contracts.find(c => c.id === event.contractId);
            displayId = formatContractDisplayId(contract, event.contractId);
        }
        return { displayId };
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <div
                className="bg-app-card w-full max-w-md rounded-lg shadow-2xl border border-app overflow-hidden animate-fade-in flex flex-col max-h-[80vh]"
                onClick={e => e.stopPropagation()}
            >
                {/* Header Modal */}
                <div className="p-4 border-b border-app flex justify-between items-center bg-gray-50 dark:bg-gray-800 shrink-0">
                    <h3 className="font-bold text-lg text-app-primary capitalize">
                        {data.date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Danh sách sự kiện (Có thanh cuộn nếu dài) */}
                <div className="p-4 overflow-y-auto space-y-3 bg-white dark:bg-gray-900">
                    {data.events.length > 0 ? data.events.map(event => {
                        let colorClass = 'border-gray-500 bg-gray-50 dark:bg-gray-900/30';
                        let icon = '';
                        let textColor = 'text-gray-800 dark:text-gray-200';

                        if (event.type === 'actual') {
                            colorClass = 'border-green-500 bg-green-50 dark:bg-green-900/30';
                            icon = '💰';
                            textColor = 'text-green-800 dark:text-green-200';
                        } else if (event.type === 'payment') {
                            colorClass = 'border-red-500 bg-red-50 dark:bg-red-900/30';
                            icon = '💸';
                            textColor = 'text-red-800 dark:text-red-200';
                        } else if (event.type === 'scheduled') {
                            if (event.flow === 'income') {
                                colorClass = 'border-blue-500 bg-blue-50 dark:bg-blue-900/30';
                                icon = '📥';
                                textColor = 'text-blue-800 dark:text-blue-200';
                            }
                            else if (event.flow === 'expense') {
                                colorClass = 'border-orange-500 bg-orange-50 dark:bg-orange-900/30';
                                icon = '📤';
                                textColor = 'text-orange-800 dark:text-orange-200';
                            }
                        } else if (event.type === 'payment-milestone') {
                            if (event.status === 'done') {
                                colorClass = 'border-green-400 bg-green-50/50 dark:bg-green-900/20 opacity-60';
                                icon = '✅';
                                textColor = 'text-green-700 dark:text-green-300 line-through decoration-2 decoration-green-500/50';
                            } else if (event.status === 'overdue') {
                                colorClass = 'border-red-500 bg-red-50 dark:bg-red-900/40';
                                icon = '⚠️';
                                textColor = 'text-red-800 dark:text-red-200 font-bold';
                            } else if (event.status === 'partial') {
                                colorClass = 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/30';
                                icon = '⏳';
                                textColor = 'text-yellow-800 dark:text-yellow-200';
                            } else {
                                // Pending
                                colorClass = 'border-sky-400 bg-sky-50 dark:bg-sky-900/20';
                                icon = '📅';
                                textColor = 'text-sky-700 dark:text-sky-300';
                            }
                        }

                        const { displayId } = getDisplayInfo(event);

                        return (
                            <div
                                key={event.id}
                                onClick={() => onEventClick(event)}
                                className={`p-3 rounded-lg border-l-4 shadow-sm border border-gray-100 dark:border-gray-700 ${colorClass} cursor-pointer hover:shadow-md transition-shadow hover:brightness-95 dark:hover:brightness-110 group`}
                                title="Bấm để xem chi tiết lịch sử giao dịch"
                            >
                                <div className="flex justify-between items-start gap-3">
                                    <span className="text-xl leading-none pt-0.5">{icon}</span>
                                    <div className="flex-grow">
                                        <div className="flex justify-between items-start">
                                            <p className={`font-bold text-sm ${textColor} group-hover:underline`}>{event.description}</p>
                                            <p className="text-sm font-mono font-bold text-app-primary ml-2 whitespace-nowrap">{event.amount.toLocaleString('vi-VN')} đ</p>
                                        </div>
                                        <p className="text-xs text-app-secondary mt-1 flex justify-between items-center">
                                            <span>
                                                {event.customerName || 'N/A'}
                                                {displayId && <span className="font-mono opacity-70 ml-1">({displayId})</span>}
                                            </span>
                                            <span className="text-[10px] text-blue-500 underline opacity-0 group-hover:opacity-100 transition-opacity">Xem chi tiết &rarr;</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }) : (
                        <p className="text-center text-gray-400 italic py-4">Không có giao dịch nào.</p>
                    )}
                </div>

                {/* Footer Modal */}
                <div className="p-3 border-t border-app bg-gray-50 dark:bg-gray-800 flex justify-end shrink-0">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded text-sm font-bold text-app-primary transition-colors">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

interface FinancialCalendarProps {
    events: FinancialCalendarEvent[];
    currentDate: Date;
    setCurrentDate: (date: Date) => void;
    monthlyTotals: {
        actual: number;
        scheduled: number;
    };
    onEventClick?: (event: FinancialCalendarEvent) => void;
}

const FinancialCalendar: React.FC<FinancialCalendarProps> = ({ events, currentDate, setCurrentDate, monthlyTotals, onEventClick }) => {
    const [modalData, setModalData] = useState<{ events: FinancialCalendarEvent[]; date: Date } | null>(null);

    const weekDays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
    const today = getVietnamToday();
    today.setHours(0, 0, 0, 0);

    const changeMonth = (amount: number) => {
        const newDate = new Date(currentDate);
        newDate.setDate(1);
        newDate.setMonth(newDate.getMonth() + amount);
        setCurrentDate(newDate);
    };

    const getMonthGrid = (date: Date): Date[] => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDayOfMonth = new Date(year, month, 1);
        const dayOfWeek = firstDayOfMonth.getDay();
        const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const startDate = new Date(firstDayOfMonth);
        startDate.setDate(firstDayOfMonth.getDate() - daysToSubtract);

        const daysInGrid: Date[] = [];
        for (let i = 0; i < 42; i++) {
            const day = new Date(startDate);
            day.setDate(startDate.getDate() + i);
            daysInGrid.push(day);
        }
        return daysInGrid;
    };

    const { monthGridDays, eventsByDate } = useMemo(() => {
        const grid = getMonthGrid(currentDate);

        const grouped = events.reduce((acc, event) => {
            // Normalize event date to YYYY-MM-DD string for consistent grouping
            let dateStr = event.date;
            // Always try to get YYYY-MM-DD
            if (dateStr.includes('T')) {
                dateStr = dateStr.split('T')[0];
            } else if (dateStr.length > 10) {
                // Fallback
                try {
                    dateStr = new Date(event.date).toISOString().split('T')[0];
                } catch (e) { dateStr = event.date; }
            }

            if (!acc[dateStr]) acc[dateStr] = { actualIncome: 0, actualExpense: 0, scheduledIncome: 0, scheduledExpense: 0, details: [] };
            acc[dateStr].details.push(event);

            if (event.type === 'actual') acc[dateStr].actualIncome += event.amount;
            else if (event.type === 'payment') acc[dateStr].actualExpense += event.amount;
            else if (event.type === 'scheduled') {
                if (event.flow === 'income') acc[dateStr].scheduledIncome += event.amount;
                else if (event.flow === 'expense') acc[dateStr].scheduledExpense += event.amount;
            }
            else if (event.type === 'payment-milestone') {
                // Only add to scheduled income if NOT done? 
                // Or always add to show "Total Payable"?
                // "Tổng phải thu (HĐ)" typically means Total Expected.
                acc[dateStr].scheduledIncome += event.amount;
            }

            return acc;
        }, {} as Record<string, { actualIncome: number; actualExpense: number; scheduledIncome: number; scheduledExpense: number; details: FinancialCalendarEvent[] }>);

        return { monthGridDays: grid, eventsByDate: grouped };
    }, [currentDate, events]);

    return (
        <div className="flex flex-col h-full">
            {modalData && (
                <DailyPopover
                    data={modalData}
                    onClose={() => setModalData(null)}
                    onEventClick={(event) => {
                        if (onEventClick) {
                            onEventClick(event);
                        }
                    }}
                />
            )}

            <div className="flex-shrink-0 flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <button onClick={() => changeMonth(-1)} className="px-3 py-1.5 border rounded-md text-sm hover:bg-app-hover">&lt;</button>
                    <button onClick={() => setCurrentDate(getVietnamToday())} className="px-3 py-1.5 border rounded-md text-sm font-semibold hover:bg-app-hover">Hôm nay</button>
                    <button onClick={() => changeMonth(1)} className="px-3 py-1.5 border rounded-md text-sm hover:bg-app-hover">&gt;</button>
                </div>
                <span className="font-semibold text-lg">{`Tháng ${currentDate.getMonth() + 1}, ${currentDate.getFullYear()}`}</span>
                <div className="flex items-baseline gap-4 text-sm">
                    <div>
                        <span className="text-app-secondary">Thực thu: </span>
                        <span className="font-bold text-green-600">{monthlyTotals.actual.toLocaleString('vi-VN')} đ</span>
                    </div>
                    <div>
                        <span className="text-app-secondary">Tổng phải thu (HĐ): </span>
                        <span className="font-bold text-blue-500">{monthlyTotals.scheduled.toLocaleString('vi-VN')} đ</span>
                    </div>
                </div>
            </div>

            <div className="flex-grow flex flex-col border-t border-l border-app bg-app-card">
                {/* Header Row */}
                <div className="grid grid-cols-7 flex-shrink-0">
                    {weekDays.map((dayName) => (
                        <div key={dayName} className="text-center py-2 border-b border-r border-app font-bold text-sm text-app-secondary bg-gray-50 dark:bg-gray-800">
                            {dayName}
                        </div>
                    ))}
                </div>

                {/* Calendar Body - Using h-full and flex-grow to ensure it fills available space */}
                <div className="grid grid-cols-7 grid-rows-6 flex-grow">
                    {monthGridDays.map((day) => {
                        const dateString = toLocalDateString(day);
                        const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                        const isToday = day.getTime() === today.getTime();
                        const dayData = eventsByDate[dateString];

                        const cellClasses = `border-r border-b border-app p-1 md:p-2 flex flex-col h-full min-h-[120px] transition-colors ${!isCurrentMonth ? 'bg-app-bg text-gray-400' : 'hover:bg-sky-50 dark:hover:bg-sky-900/40 cursor-pointer'}`;
                        const dayNumberClasses = `font-bold text-sm ${isToday ? 'bg-[var(--color-accent-600)] text-white rounded-full h-6 w-6 flex items-center justify-center' : ''}`;

                        return (
                            <div
                                key={dateString}
                                className={cellClasses}
                                onClick={(e) => {
                                    if (dayData && dayData.details.length > 0) {
                                        setModalData({ events: dayData.details, date: day });
                                    }
                                }}
                            >
                                <div className="flex justify-between items-start">
                                    <span className={dayNumberClasses}>{day.getDate()}</span>
                                </div>

                                <div className="flex-grow flex flex-col justify-start gap-1 mt-1 overflow-hidden min-w-0">
                                    {dayData?.scheduledIncome > 0 && (
                                        <div className="bg-blue-50 dark:bg-blue-900/20 px-1 rounded truncate min-w-0">
                                            <p className="text-[10px] text-blue-600 font-semibold truncate" title={`Phát sinh thu (HĐ): ${dayData.scheduledIncome.toLocaleString('vi-VN')} đ`}>
                                                +{dayData.scheduledIncome.toLocaleString('vi-VN')}
                                            </p>
                                        </div>
                                    )}
                                    {dayData?.scheduledExpense > 0 && (
                                        <div className="bg-orange-50 dark:bg-orange-900/20 px-1 rounded truncate min-w-0">
                                            <p className="text-[10px] text-orange-600 font-semibold truncate" title={`Phát sinh chi (Lương/PO): ${dayData.scheduledExpense.toLocaleString('vi-VN')} đ`}>
                                                -{dayData.scheduledExpense.toLocaleString('vi-VN')}
                                            </p>
                                        </div>
                                    )}

                                    {(dayData?.actualIncome > 0 || dayData?.actualExpense > 0) && <div className="border-t border-gray-200 dark:border-gray-700 w-full my-0.5"></div>}

                                    {dayData?.actualIncome > 0 && (
                                        <div className="px-1 truncate min-w-0">
                                            <p className="text-[10px] font-bold text-green-700 truncate" title={`Thực thu: ${dayData.actualIncome.toLocaleString('vi-VN')} đ`}>
                                                💰 +{dayData.actualIncome.toLocaleString('vi-VN')}
                                            </p>
                                        </div>
                                    )}
                                    {dayData?.actualExpense > 0 && (
                                        <div className="px-1 truncate min-w-0">
                                            <p className="text-[10px] font-bold text-red-600 truncate" title={`Thực chi: ${dayData.actualExpense.toLocaleString('vi-VN')} đ`}>
                                                💸 -{dayData.actualExpense.toLocaleString('vi-VN')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default FinancialCalendar;
