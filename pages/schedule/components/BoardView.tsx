
import React, { useState } from 'react';
import { FormattedEvent } from '../useScheduleData';
import ScheduleEventCard from './ScheduleEventCard';
import DailyDetailPopover from './DailyDetailPopover';
import { getVietnamToday, toLocalDateString } from '../../../utils/dateUtils';
import {
    ArchiveBoxIcon,
    MapPinIcon,
    CameraIcon,
    PhotoIcon,
    DocumentTextIcon,
    TshirtIcon,
    DressIcon, // Import DressIcon
    ArrowUpIcon,
    ArrowDownIcon
} from '../../contracts/components/shared/Icons';

interface BoardViewProps {
    events: FormattedEvent[];
    currentDate: Date;
    onEventClick: (event: FormattedEvent) => void;
}

// ... (Keep existing Helper functions for holiday) ...
const lunarNewYearDates: Record<number, string> = {
    2023: '2023-01-22',
    2024: '2024-02-10',
    2025: '2025-01-29',
    2026: '2026-02-17',
    2027: '2027-02-06',
    2028: '2028-01-26',
    2029: '2029-02-13',
    2030: '2030-02-03',
};

const isHoliday = (date: Date): boolean => {
    const localYear = date.getFullYear();
    const localMonth = date.getMonth() + 1;
    const localDay = date.getDate();

    if ((localMonth === 1 && localDay === 1) || (localMonth === 4 && localDay === 30) || (localMonth === 5 && localDay === 1) || (localMonth === 9 && localDay === 2)) return true;
    const dateAtUTC = Date.UTC(localYear, date.getMonth(), localDay);
    const getUTCTimestamp = (dateStr: string | undefined): number | null => { if (!dateStr) return null; const [y, m, d] = dateStr.split('-').map(Number); return Date.UTC(y, m - 1, d); };
    const tetThisYearUTC = getUTCTimestamp(lunarNewYearDates[localYear]);
    if (tetThisYearUTC) { const eveUTC = tetThisYearUTC - (24 * 60 * 60 * 1000); const endUTC = tetThisYearUTC + (4 * 24 * 60 * 60 * 1000); if (dateAtUTC >= eveUTC && dateAtUTC <= endUTC) return true; }
    const tetNextYearUTC = getUTCTimestamp(lunarNewYearDates[localYear + 1]);
    if (tetNextYearUTC) { const nextEveUTC = tetNextYearUTC - (24 * 60 * 60 * 1000); if (dateAtUTC === nextEveUTC) return true; }
    return false;
};

// Helper for Costume Icon - UPDATED to use DressIcon
const CostumeIcon = ({ direction }: { direction: 'out' | 'in' }) => (
    <div className="flex items-center justify-center relative w-4 h-4 shrink-0">
        <DressIcon className="h-3.5 w-3.5" />
        <div className={`absolute -right-1 -bottom-1 w-2 h-2 rounded-full flex items-center justify-center border border-white ${direction === 'out' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
            {direction === 'out' ? <ArrowUpIcon className="h-1.5 w-1.5 transform rotate-45" /> : <ArrowDownIcon className="h-1.5 w-1.5" />}
        </div>
    </div>
);


const getEventGroup = (event: FormattedEvent) => {
    const title = event.title.toLowerCase();
    const type = event.type;

    // 1. NGÀY TỔ CHỨC CHUNG (PRIORITY)
    if (title.includes('cưới chung') || title.includes('cưới hỏi chung'))
        return { id: 'combined_day', label: 'Ngày ăn hỏi, cưới chung', color: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 font-bold', sort: -1 };

    // 2. MOVED UP: Photo (Camera Icon)
    // Fix: "Chụp ảnh Ngày Cưới" should be grouped as Photo, not Wedding Day
    if (type.includes('Chụp ảnh'))
        return { id: 'photo', label: 'Chụp ảnh', color: 'bg-blue-100 text-blue-700 border-blue-200', sort: 2, icon: <CameraIcon className="h-3 w-3 shrink-0" /> };

    // 3. MOVED UP: Makeup
    if (type.includes('Makeup') || type === 'Chụp ảnh Studio')
        return { id: 'makeup', label: 'Makeup', color: 'bg-pink-100 text-pink-700 border-pink-200', sort: 3 };

    // 4. MAIN EVENT DAYS (Wedding/Engagement)
    if (type.includes('Ngày Cưới') || title.includes('ngày cưới'))
        return { id: 'wed_day', label: 'Ngày Cưới', color: 'bg-purple-100 text-purple-800 border-purple-200 font-bold', sort: 0 };

    if (type.includes('Ngày Ăn hỏi') || title.includes('ăn hỏi') && type.includes('Ngày'))
        return { id: 'eng_day', label: 'Ngày Ăn hỏi', color: 'bg-rose-100 text-rose-800 border-rose-200 font-bold', sort: 1 };

    // 5. COSTUME LOGISTICS (Tshirt + Arrow)

    // a. MERGED (Cưới Hỏi)
    if (title.includes('cưới hỏi')) {
        if (title.includes('lấy')) return { id: 'pickup_merged', label: 'Lấy trang phục (Cưới, Ăn hỏi chung)', color: 'bg-green-100 text-green-800 border-green-200', sort: 4, icon: <CostumeIcon direction="out" /> };
        if (title.includes('trả')) return { id: 'return_merged', label: 'Trả trang phục (Cưới, Ăn hỏi chung)', color: 'bg-red-100 text-red-800 border-red-200', sort: 5, icon: <CostumeIcon direction="in" /> };
    }

    // b. SPECIFIC (Ăn hỏi / Cưới)
    if (title.includes('lấy') && title.includes('ăn hỏi')) return { id: 'pickup_eng', label: 'Lấy trang phục Ăn hỏi', color: 'bg-lime-100 text-lime-800 border-lime-200', sort: 4.1, icon: <CostumeIcon direction="out" /> };
    if (title.includes('lấy') && title.includes('cưới')) return { id: 'pickup_wed', label: 'Lấy trang phục Cưới', color: 'bg-green-100 text-green-700 border-green-200', sort: 4.2, icon: <CostumeIcon direction="out" /> };

    if (title.includes('trả') && title.includes('ăn hỏi')) return { id: 'return_eng', label: 'Trả trang phục Ăn hỏi', color: 'bg-orange-100 text-orange-700 border-orange-200', sort: 5.1, icon: <CostumeIcon direction="in" /> };
    if (title.includes('trả') && title.includes('cưới')) return { id: 'return_wed', label: 'Trả trang phục Cưới', color: 'bg-red-100 text-red-700 border-red-200', sort: 5.2, icon: <CostumeIcon direction="in" /> };

    // 7. Handover
    if (type === 'Bàn giao Ảnh sửa') return { id: 'file', label: 'Trả File ảnh sửa', color: 'bg-cyan-100 text-cyan-700 border-cyan-200', sort: 6, icon: <DocumentTextIcon className="h-3 w-3 shrink-0" /> };
    if (type === 'Bàn giao Ảnh in') return { id: 'print', label: 'Trả Ảnh in', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', sort: 7, icon: <PhotoIcon className="h-3 w-3 shrink-0" /> };

    // 8. Concept Shoots (NEW)
    if (type === 'Chụp Concept Mẫu')
        return { id: 'concept', label: 'Chụp Concept Mẫu', color: 'bg-orange-100 text-orange-800 border-orange-200 font-bold', sort: 2.5, icon: <CameraIcon className="h-3 w-3 shrink-0" /> };

    return { id: 'other', label: 'Khác', color: 'bg-gray-100 text-gray-700 border-gray-200', sort: 9 };
};

const BoardView: React.FC<BoardViewProps> = ({ events, currentDate, onEventClick }) => {
    const [popoverData, setPopoverData] = useState<{ events: FormattedEvent[]; date: Date; title?: string } | null>(null);
    const weekDays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
    const today = getVietnamToday();
    today.setHours(0, 0, 0, 0);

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

    const eventsByDateString = events.reduce((acc, event) => {
        const date = event.date;
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push(event);
        return acc;
    }, {} as Record<string, FormattedEvent[]>);

    const handleGroupClick = (e: React.MouseEvent, date: Date, events: FormattedEvent[], groupLabel: string) => {
        e.stopPropagation();
        setPopoverData({ events, date, title: groupLabel });
    };

    const handleCellClick = (date: Date, events: FormattedEvent[]) => {
        if (events.length > 0) {
            setPopoverData({ events, date, title: 'Tất cả lịch' });
        }
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-900">
            {popoverData && (
                <DailyDetailPopover
                    data={popoverData}
                    onClose={() => setPopoverData(null)}
                    onEventClick={(event) => {
                        setPopoverData(null);
                        onEventClick(event);
                    }}
                />
            )}

            {/* Weekday headers - Sticky at top */}
            <div className="grid grid-cols-7 flex-shrink-0 bg-white dark:bg-gray-900 border-b border-app shadow-sm z-20 sticky top-0">
                {weekDays.map((dayName, index) => {
                    const isWeekend = index === 5 || index === 6;
                    return (
                        <div key={dayName} className={`text-center py-2 border-r border-app font-bold uppercase text-[11px] last:border-r-0 ${isWeekend ? 'text-red-500' : 'text-app-secondary'}`}>
                            {dayName}
                        </div>
                    );
                })}
            </div>

            {/* Scrollable Month Grid - Full Height Scrolling */}
            <div className="flex-grow overflow-y-auto custom-scrollbar relative">
                <div className="grid grid-cols-7 auto-rows-[minmax(200px,auto)] border-l border-app border-t-0">
                    {monthGridDays.map((day, idx) => {
                        const dateString = toLocalDateString(day);
                        const isCurrentMonth = day.getMonth() === currentDate.getMonth();
                        const isToday = day.getTime() === today.getTime();
                        const dayOfWeek = day.getDay();
                        const isWeekend = dayOfWeek === 6 || dayOfWeek === 0;
                        const isHolidayDay = isHoliday(day);

                        const dayEvents = eventsByDateString[dateString] || [];

                        // --- GROUPING LOGIC ---
                        const groupedEvents: Record<string, { label: string, color: string, events: FormattedEvent[], sort: number, icon?: React.ReactNode }> = {};

                        dayEvents.forEach(event => {
                            const groupInfo = getEventGroup(event);
                            if (!groupedEvents[groupInfo.id]) {
                                groupedEvents[groupInfo.id] = { ...groupInfo, events: [] };
                            }
                            groupedEvents[groupInfo.id].events.push(event);
                        });

                        const sortedGroups = Object.values(groupedEvents).sort((a, b) => a.sort - b.sort);
                        // ----------------------

                        const cellClasses = [
                            'border-r border-b border-app p-1 flex flex-col transition-colors relative min-h-[200px]',
                            !isCurrentMonth ? 'bg-gray-50/50 dark:bg-gray-900/50' : 'bg-white dark:bg-gray-900 hover:bg-sky-50 dark:hover:bg-sky-900/40 cursor-pointer',
                        ].join(' ');

                        const dayNumberClasses = [
                            'font-bold text-sm leading-none p-1.5 rounded-full w-7 h-7 flex items-center justify-center mb-1',
                            isToday ? 'bg-[var(--color-accent-600)] text-white shadow-md' : '',
                            !isCurrentMonth ? 'text-gray-400' : ((isWeekend || isHolidayDay) ? 'text-red-500' : 'text-app-primary')
                        ].join(' ');

                        return (
                            <div key={`${dateString}-${idx}`} className={cellClasses} onClick={() => handleCellClick(day, dayEvents)}>
                                <div className="flex items-start justify-between px-0.5 shrink-0">
                                    <div className={dayNumberClasses}>{day.getDate()}</div>
                                    {/* Optional: Add Lunar date here if needed */}
                                </div>

                                {/* Content Area - Scrollable Container for individual cell */}
                                <div className="flex-grow flex flex-col gap-1 pr-0.5 pb-1 overflow-y-auto max-h-[240px] custom-scrollbar">
                                    {sortedGroups.map((group) => (
                                        <div
                                            key={group.label}
                                            onClick={(e) => handleGroupClick(e, day, group.events, group.label)}
                                            className={`
                                                flex justify-between items-center
                                                px-1.5 py-0.5 rounded-[3px] border shadow-sm
                                                text-[10px] leading-3.5 font-semibold tracking-tight
                                                cursor-pointer hover:brightness-95 hover:scale-[1.02] transition-transform
                                                ${group.color}
                                            `}
                                            title={`${group.label}: ${group.events.length} sự kiện`}
                                        >
                                            <div className="flex items-center gap-1 min-w-0">
                                                {/* Use specific icon if available, else check defaults */}
                                                {group.icon ? group.icon : (
                                                    (group.label.includes('Chụp') && !group.label.includes('Studio')) && (
                                                        <MapPinIcon className="h-3 w-3 shrink-0" />
                                                    )
                                                )}
                                                <span className="truncate">{group.label}</span>
                                            </div>
                                            <span className="ml-1 text-[10px] font-extrabold bg-white/40 px-1 rounded min-w-[14px] text-center">{group.events.length}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default BoardView;
