
import React from 'react';
import { FormattedEvent } from '../useScheduleData';
import { ExclamationTriangleIcon, MapPinIcon, ClockIcon } from '../../contracts/components/shared/Icons';

interface ScheduleEventCardProps {
    event: FormattedEvent;
    onEventClick: (event: FormattedEvent) => void;
}

const getTypeColorClass = (type: string) => {
    if (type.includes('Chụp ảnh')) return 'border-blue-500 bg-blue-50 dark:bg-blue-900/30';
    if (type.includes('Makeup')) return 'border-pink-500 bg-pink-50 dark:bg-pink-900/30';
    if (type.includes('Bàn giao Trang phục')) return 'border-teal-500 bg-teal-50 dark:bg-teal-900/30';
    if (type === 'Bàn giao Ảnh sửa') return 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/30';
    if (type === 'Bàn giao Ảnh in') return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/30';
    if (type.includes('Bàn giao Sản phẩm')) return 'border-green-500 bg-green-50 dark:bg-green-900/30';
    if (type.includes('Ngày')) return 'border-purple-500 bg-purple-50 dark:bg-purple-900/30';
    if (type.includes('Lịch phát sinh') || type.includes('Chụp Concept Mẫu')) return 'border-orange-500 bg-orange-50 dark:bg-orange-900/30';
    if (type.includes('Nghỉ')) return 'border-gray-500 bg-gray-200 dark:bg-gray-700/50';
    if (type.includes('Làm thêm') || type.includes('OT')) return 'border-green-600 bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-100';
    if (type === 'Đi muộn') return 'border-amber-500 bg-amber-50 dark:bg-amber-900/30';
    if (type === 'Về sớm') return 'border-orange-500 bg-orange-50 dark:bg-orange-900/30';
    if (type.includes('KPI') || type.includes('Hạn chót')) return 'border-red-500 bg-red-50 dark:bg-red-900/30';
    if (type.includes('Lịch tư vấn')) return 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/30 text-cyan-800 dark:text-cyan-200';
    if (type.includes('CSKH')) return 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200';
    return 'border-gray-400 bg-gray-50 dark:bg-gray-700/30';
};

const getStatusBadgeClass = (status: string) => {
    const s = status.toLowerCase();

    // Check for "Trễ" prefix first for priority warning styling
    if (s.startsWith('trễ') || s.startsWith('quá hạn')) {
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border border-red-200 font-bold';
    }

    // Finished / Approved States
    if (s.includes('đã hoàn thành') || s.includes('đã xong') || s.includes('ok') || s.includes('đã duyệt') || s.includes('nhận kiểm tra')) {
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border border-green-200';
    }

    // In Progress / Active States (Detailed)
    // ADDED: "đang sửa", "đã chọn", "đã gửi" (for raw photos)
    if (s.includes('đang thực hiện') || s.includes('đang sửa') || s.includes('chọn ảnh') || s.includes('gửi ảnh') || s.includes('đã chọn') || s.includes('sửa fix')) {
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border border-blue-200 animate-pulse';
    }

    // Waiting / Third Party States
    // ADDED: "gửi xưởng", "chờ", "fix lỗi"
    if (s.includes('gửi xưởng') || s.includes('chờ') || s.includes('fix lỗi') || s.includes('đã gửi')) {
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300 border border-purple-200';
    }

    // Warning / Error States
    if (s.includes('chưa xong') || s.includes('muộn') || s.includes('trễ') || s.includes('lỗi')) {
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border border-red-200 font-bold';
    }

    // Future / Pending States
    if (s.includes('chưa tới') || s.includes('sắp tới')) {
        return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 border border-gray-200';
    }

    return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300';
};

const ScheduleEventCard: React.FC<ScheduleEventCardProps> = ({ event, onEventClick }) => {
    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (event.contractId) {
            onEventClick(event);
        }
    };

    const cursorClass = event.contractId ? 'cursor-pointer hover:shadow-md hover:scale-[1.02]' : 'cursor-default';

    const staffByTeam = event.staff.reduce((acc, s) => {
        const teamKey = s.team as string;
        if (!acc[teamKey]) acc[teamKey] = [];
        acc[teamKey].push(s);
        return acc;
    }, {} as Record<string, typeof event.staff>);

    // Format time display: Use timeDisplay (if set) OR startTime-endTime OR fallback
    const timeText = event.timeDisplay || (event.startTime ? `${event.startTime} ${event.endTime ? `- ${event.endTime}` : ''}` : null);

    // Custom styling for completion details based on lateness
    const completionDetailClass = event.isLateCompletion
        ? 'text-[10px] text-red-600 mt-1 italic border-t border-red-200 pt-0.5 font-bold'
        : 'text-[10px] text-green-700 mt-1 italic border-t border-green-200 pt-0.5';

    return (
        <div
            onClick={handleClick}
            className={`p-2 rounded-lg border-l-4 shadow-sm transition-all flex flex-col justify-between ${getTypeColorClass(event.type)} ${cursorClass}`}
        >
            <div>
                <div className="flex justify-between items-start mb-1">
                    {timeText ? (
                        <p className={`text-xs font-bold ${event.timeDisplay ? 'text-red-500 italic' : 'text-app-primary'}`}>
                            {timeText}
                        </p>
                    ) : <div />}
                    {event.status && (
                        <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full uppercase ${getStatusBadgeClass(event.status)}`}>
                            {event.status}
                        </span>
                    )}
                </div>

                <p className="font-bold text-app-primary text-xs mt-0.5 mb-1 leading-tight">{event.title}</p>

                {/* Linked Contract/Lead Display */}
                {event.contractId && (
                    <div className="flex items-center gap-1 text-[10px] text-blue-700 dark:text-blue-300 mb-1 bg-blue-100 dark:bg-blue-900/30 px-2 py-0.5 rounded">
                        <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span className="font-semibold">HĐ: {event.contractId}</span>
                    </div>
                )}

                {event.leadId && (
                    <div className="flex items-center gap-1 text-[10px] text-purple-700 dark:text-purple-300 mb-1 bg-purple-100 dark:bg-purple-900/30 px-2 py-0.5 rounded">
                        <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span className="font-semibold">Lead: {event.leadName || event.leadId}</span>
                    </div>
                )}

                {/* Location Display */}
                {event.location && (
                    <div className="flex items-center gap-1 text-[10px] text-gray-600 dark:text-gray-400 mb-1">
                        <MapPinIcon className={`h-3 w-3 shrink-0 ${event.location === 'Chưa chọn vị trí' ? 'text-red-500' : ''}`} />
                        <span className={`truncate ${event.location === 'Chưa chọn vị trí' ? 'text-red-500 italic font-bold' : ''}`}>
                            {event.location}
                        </span>
                    </div>
                )}

                <div className="text-xs text-gray-600 dark:text-gray-400 mb-1 leading-snug">
                    {event.zaloGroupName}
                </div>

                {event.completionDetails && (
                    <p className={completionDetailClass}>
                        {event.completionDetails}
                    </p>
                )}

                {/* Added Notes Display */}
                {event.notes && (
                    <div className="mt-1 text-[10px] text-gray-700 dark:text-gray-300 italic border-l-2 border-gray-400 pl-1.5 bg-gray-50/50 dark:bg-gray-800/50 rounded-r py-0.5 break-words">
                        <span className="font-semibold not-italic">Ghi chú:</span> {event.notes}
                    </div>
                )}

                {event.missingRoles && event.missingRoles.length > 0 && (
                    <div className="mt-1 flex items-start gap-1 text-[10px] text-red-600 font-bold bg-red-50 dark:bg-red-900/30 p-1 rounded border border-red-200 dark:border-red-800 animate-pulse">
                        <ExclamationTriangleIcon className="h-3 w-3 mt-0.5" />
                        <span>Thiếu: {event.missingRoles.join(', ')}</span>
                    </div>
                )}
            </div>

            {event.staff.length > 0 && (
                <div className="mt-2 pt-1.5 border-t border-app/30 space-y-1">
                    {Object.entries(staffByTeam).map(([team, members]) => {
                        const staffMembers = members as typeof event.staff;
                        return (
                            <div key={team} className="flex items-center gap-1 text-[10px]">
                                <span className="font-bold text-gray-500 uppercase w-12 shrink-0">{team}:</span>
                                <div className="flex -space-x-1.5 overflow-hidden">
                                    {staffMembers.map(s => (
                                        <img
                                            key={s.id}
                                            className="inline-block h-4 w-4 rounded-full ring-1 ring-white dark:ring-gray-800 object-cover"
                                            src={`https://picsum.photos/seed/p${s.id}/40/40`}
                                            alt={s.name}
                                            title={`${s.name} (${s.team})`}
                                        />
                                    ))}
                                </div>
                                <span className="text-gray-700 dark:text-gray-300 truncate ml-1">
                                    {staffMembers.map(m => m.name).join(', ')}
                                </span>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    );
};

export default ScheduleEventCard;
