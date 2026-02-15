
import React, { useState, useMemo } from 'react';
import { EnrichedUsageRecord } from '../../../types';
import { toLocalDateString } from '../../../utils/dateUtils';

interface UsageCalendarProps {
    usageRecords: EnrichedUsageRecord[];
    onOpenContract: (contractId: string, focusField: string | null) => void;
}

const getPurposeStyle = (purpose: string): string => {
    if (purpose.includes('Studio')) return 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200';
    if (purpose.includes('Ăn hỏi')) return 'border-pink-500 bg-pink-50 dark:bg-pink-900/30 text-pink-800 dark:text-pink-200';
    if (purpose.includes('Cưới')) return 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-200';
    if (purpose.includes('Chụp mẫu')) return 'border-purple-500 bg-purple-50 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200';
    return 'border-slate-400 bg-slate-50 dark:bg-slate-700/30 text-slate-700 dark:text-slate-300';
};

const generateFocusField = (record: EnrichedUsageRecord): string | null => {
    if (!record.focusContext) return null;
    const { type, conceptIndex, memberId, dayKey, costumeKey } = record.focusContext;
    if (type === 'shootDay') return `shootDayInfo.concepts.${conceptIndex}.costumes.${memberId}.button`;
    if (type === 'eventDay') return `${dayKey}.costumes.${costumeKey}.button`;
    return null;
}

const UsageCalendar: React.FC<UsageCalendarProps> = ({ usageRecords, onOpenContract }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const weekDays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];

    const changeMonth = (amount: number) => {
        const newDate = new Date(currentDate);
        newDate.setDate(1);
        newDate.setMonth(newDate.getMonth() + amount);
        setCurrentDate(newDate);
    };

    const getMonthDisplay = () => `Tháng ${currentDate.getMonth() + 1}, ${currentDate.getFullYear()}`;

    const getMonthGrid = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDayOfMonth = new Date(year, month, 1);
        const dayOfWeek = firstDayOfMonth.getDay();
        const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const startDate = new Date(firstDayOfMonth);
        startDate.setDate(firstDayOfMonth.getDate() - daysToSubtract);
        
        const daysInGrid = [];
        for (let i = 0; i < 42; i++) {
            const day = new Date(startDate);
            day.setDate(startDate.getDate() + i);
            daysInGrid.push(day);
        }
        return daysInGrid;
    };
    
    const monthGridDays = getMonthGrid(currentDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const recordsByDate = useMemo(() => {
        const map = new Map<string, EnrichedUsageRecord[]>();
        if (!usageRecords) return map;
        usageRecords.forEach(record => {
            const start = new Date(record.startDate + "T00:00:00");
            const end = new Date(record.endDate + "T00:00:00");
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
                const dateString = toLocalDateString(d);
                if (!map.has(dateString)) map.set(dateString, []);
                map.get(dateString)!.push(record);
            }
        });
        return map;
    }, [usageRecords]);

    return (
        <div className="flex flex-col h-full bg-app-card p-4 rounded-lg shadow-md border border-app">
            <div className="flex-shrink-0 flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <button onClick={() => changeMonth(-1)} className="px-3 py-1.5 border rounded-md text-sm hover:bg-app-hover">&lt;</button>
                    <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1.5 border rounded-md text-sm font-semibold hover:bg-app-hover">Hôm nay</button>
                    <button onClick={() => changeMonth(1)} className="px-3 py-1.5 border rounded-md text-sm hover:bg-app-hover">&gt;</button>
                </div>
                <span className="font-semibold text-lg">{getMonthDisplay()}</span>
            </div>
            
            <div className="grid grid-cols-7 sticky top-0 bg-app-card z-10 flex-shrink-0">
                {weekDays.map((dayName) => (
                    <div key={dayName} className="text-center py-2 border-b-2 border-r border-app font-bold text-sm last:border-r-0 text-app-secondary">{dayName.substring(0, 3)}</div>
                ))}
            </div>
            
            <div className="grid grid-cols-7 grid-rows-6 flex-grow [&>*:nth-child(7n)]:border-r-0">
                {monthGridDays.map((day) => {
                    const dateString = toLocalDateString(day);
                    const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                    const isToday = day.getTime() === today.getTime();
                    const dayOfWeek = day.getDay();
                    const isWeekend = dayOfWeek === 6 || dayOfWeek === 0;
                    const dayRecords = recordsByDate.get(dateString) || [];
                    
                    const groupedByEvent = (dayRecords || []).reduce((acc, record) => {
                        const eventKey = record.contractId;
                        if (!acc[eventKey]) acc[eventKey] = { customerName: record.customerName, contractId: record.contractId, purpose: record.purpose, items: {} };
                        const itemKey = record.itemName;
                        if (!acc[eventKey].items[itemKey]) acc[eventKey].items[itemKey] = { itemName: record.itemName, subCategory: record.subCategory, sizeCounts: {} };
                        const sizeKey = record.size || 'N/A';
                        const currentSizeCounts = acc[eventKey].items[itemKey].sizeCounts as Record<string, number>;
                        currentSizeCounts[sizeKey] = (currentSizeCounts[sizeKey] || 0) + 1;
                        return acc;
                    }, {} as Record<string, { customerName: string; contractId: string; purpose: string; items: Record<string, { itemName: string; subCategory?: string; sizeCounts: Record<string, number> }> }>);

                    const cellClasses = `border-r border-b border-app p-2 flex flex-col min-h-[120px] transition-colors ${!isCurrentMonth ? 'text-gray-400 dark:text-gray-500 bg-app-bg' : ''} ${isWeekend && isCurrentMonth ? 'bg-rose-50 dark:bg-rose-900/40' : ''} ${isToday ? 'relative' : ''}`;
                    const dayNumberClasses = `font-bold ${isToday ? 'bg-[var(--color-accent-600)] text-white rounded-full h-6 w-6 flex items-center justify-center text-sm' : 'text-base'}`;

                    return (
                        <div key={dateString} className={cellClasses}>
                            <div className={dayNumberClasses}>{day.getDate()}</div>
                            <div className="flex-grow space-y-2 mt-1 overflow-y-auto">
                                {Object.values(groupedByEvent).map((eventGroup: any, eventIndex) => (
                                    <div key={eventIndex} className="space-y-1 cursor-pointer group" title={`${eventGroup.customerName} (${eventGroup.contractId})`} onClick={() => {
                                            const firstRecordOfGroup = dayRecords.find(r => r.contractId === eventGroup.contractId && r.purpose === eventGroup.purpose);
                                            if (firstRecordOfGroup) {
                                                const focusField = generateFocusField(firstRecordOfGroup);
                                                onOpenContract(firstRecordOfGroup.contractId, focusField);
                                            }
                                        }}>
                                        <p className="text-[10px] font-bold text-app-primary truncate group-hover:underline">{eventGroup.customerName}</p>
                                        {Object.values(eventGroup.items).map((itemGroup: any, itemIndex) => {
                                            const totalCount = Object.values(itemGroup.sizeCounts).reduce((sum: any, count: any) => sum + count, 0);
                                            const sizeBreakdown = Object.entries(itemGroup.sizeCounts).map(([size, count]) => `Size ${size}: ${count}`).join(', ');
                                            return (
                                                <div key={itemIndex} className={`p-1 rounded text-xs border-l-2 ${getPurposeStyle(eventGroup.purpose)}`}>
                                                    <p className="font-semibold truncate">{totalCount} x {itemGroup.itemName}</p>
                                                    <p className="text-[10px] opacity-80 pl-2 truncate" title={sizeBreakdown}>({sizeBreakdown})</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default UsageCalendar;
