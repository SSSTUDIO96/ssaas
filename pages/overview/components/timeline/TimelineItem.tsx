
import React from 'react';
import { TimelineEventObj, TimelineServiceGroup } from './types';
import {
    CalendarDaysIcon, PhotoIcon, SparklesIcon, HeartIcon, CameraIcon,
    ArchiveBoxIcon, DocumentTextIcon, ClockIcon, UserGroupIcon,
    CheckBadgeIcon, ChevronDownIcon, MapPinIcon, GoogleDriveIcon, LinkIcon
} from '../../../contracts/components/shared/Icons';

interface TimelineItemProps {
    event: TimelineEventObj;
    isNext: boolean;
    isExpanded: boolean;
    onToggle: () => void;
}

const formatShortDate = (date: Date) => {
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatTime = (timeStr?: string) => {
    if (!timeStr) return '';
    return timeStr.slice(0, 5);
}

const getStatusStyles = (status: string, isNext: boolean, isExpanded: boolean) => {
    // ACTIVE (EXPANDED) STATE: Pure White (Dark Gray in Dark Mode), Strong Shadow, Flash Animation
    if (isExpanded) {
        return {
            dot: 'bg-[var(--color-accent-600)] border-white dark:border-gray-800 ring-2 ring-[var(--color-accent-200)] dark:ring-[var(--color-accent-900)]',
            text: 'text-[var(--color-accent-700)] dark:text-[var(--color-accent-300)] font-bold',
            bg: 'bg-white dark:bg-gray-800 shadow-xl ring-1 ring-[var(--color-accent-200)] dark:ring-[var(--color-accent-900)] animate-flash-highlight z-20 transform scale-[1.01]', // Flash animation here
            icon: <ChevronDownIcon className="h-4 w-4 text-white rotate-180" /> // Use arrow as indicator
        };
    }

    // INACTIVE (COLLAPSED) STATES: Muted colors, gray background
    if (status === 'completed') return {
        dot: 'bg-green-500 border-green-200 dark:border-green-900',
        text: 'text-green-700 dark:text-green-300', // High Contrast
        bg: 'bg-slate-50 dark:bg-green-900/10 border-green-200 dark:border-green-900/30 opacity-90 hover:bg-white dark:hover:bg-gray-800 hover:opacity-100 hover:shadow-md',
        icon: <CheckBadgeIcon className="h-4 w-4 text-white" />
    };
    if (isNext || status === 'active') return {
        dot: 'bg-orange-500 border-orange-200 dark:border-orange-900 animate-pulse',
        text: 'text-orange-700 dark:text-orange-300', // High Contrast
        bg: 'bg-white dark:bg-gray-800 border-orange-300 dark:border-orange-700 shadow-md ring-1 ring-orange-100 dark:ring-orange-900/50', // Dark BG for active item
        icon: <ClockIcon className="h-4 w-4 text-white" />
    };
    if (status === 'missed') return {
        dot: 'bg-gray-400 border-gray-200 dark:border-gray-700',
        text: 'text-gray-500 dark:text-gray-400 line-through',
        bg: 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 opacity-60 hover:opacity-100',
        icon: <div className="w-2 h-2 bg-white dark:bg-gray-600 rounded-full"></div>
    };
    // Pending
    return {
        dot: 'bg-slate-300 border-slate-100 dark:border-slate-700 dark:bg-slate-700',
        text: 'text-slate-500 dark:text-slate-300',
        bg: 'bg-slate-50 dark:bg-gray-800/50 border-slate-200 dark:border-gray-700 hover:bg-white dark:hover:bg-gray-800 hover:shadow-sm',
        icon: <div className="w-2 h-2 bg-white dark:bg-gray-600 rounded-full"></div>
    };
};

const getIconForType = (type: string) => {
    switch (type) {
        case 'creation': return <DocumentTextIcon className="h-5 w-5" />;
        case 'shoot': return <CameraIcon className="h-5 w-5" />;
        case 'engagement': return <SparklesIcon className="h-5 w-5" />;
        case 'wedding': return <HeartIcon className="h-5 w-5" />;
        case 'pickup': return <ArchiveBoxIcon className="h-5 w-5" />;
        case 'return': return <ArchiveBoxIcon className="h-5 w-5 transform rotate-180" />;
        case 'handover': return <PhotoIcon className="h-5 w-5" />;
        default: return <CalendarDaysIcon className="h-5 w-5" />;
    }
}

const getBgColorForType = (type: string, isExpanded: boolean) => {
    if (!isExpanded) return 'bg-gray-200 text-gray-500'; // Muted icon bg when collapsed

    switch (type) {
        case 'creation': return 'bg-gray-100 text-gray-600';
        case 'shoot': return 'bg-blue-100 text-blue-600';
        case 'engagement': return 'bg-purple-100 text-purple-600';
        case 'wedding': return 'bg-rose-100 text-rose-600';
        case 'pickup': return 'bg-orange-100 text-orange-600';
        case 'return': return 'bg-yellow-100 text-yellow-600';
        case 'handover': return 'bg-teal-100 text-teal-600';
        default: return 'bg-gray-100 text-gray-600';
    }
}

// --- SUB-COMPONENT: Service Group Renderer ---
const ServiceGroup: React.FC<{ group: TimelineServiceGroup }> = ({ group }) => {
    const isMakeup = group.icon === 'makeup';
    const headerColor = isMakeup ? 'text-rose-600' : 'text-blue-600';
    const bgColor = isMakeup ? 'bg-rose-50 border-rose-100' : 'bg-blue-50 border-blue-100';
    const icon = isMakeup ? <SparklesIcon className="h-4 w-4" /> : <CameraIcon className="h-4 w-4" />;

    return (
        <div className={`mt-3 rounded-md border ${bgColor} overflow-hidden`}>
            <div className={`px-3 py-1.5 text-xs font-bold uppercase flex items-center gap-2 border-b ${isMakeup ? 'border-rose-200 bg-rose-100/50' : 'border-blue-200 bg-blue-100/50'} ${headerColor}`}>
                {icon} {group.title}
            </div>
            <div className="p-2 space-y-2">
                {group.items.map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-0.5 pb-2 border-b border-dashed border-gray-200 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start">
                            <span className="font-bold text-sm text-gray-800">{item.label}</span>
                            <span className={`text-[10px] px-1.5 rounded border ${item.type === 'package' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                                {item.type === 'package' ? 'Trong gói' : 'Phát sinh'}
                            </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                            <UserGroupIcon className="h-3 w-3 text-gray-400" />
                            <span className={item.staffName === 'Chưa phân công' ? 'text-red-500 italic' : ''}>{item.staffName}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                            <MapPinIcon className="h-3 w-3 text-gray-400" />
                            <span className="truncate">{item.location}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};


export const TimelineItem: React.FC<TimelineItemProps> = ({ event, isNext, isExpanded, onToggle }) => {
    const styles = getStatusStyles(event.status, isNext, isExpanded);

    return (
        <div className="relative pl-14 group">
            {/* Dot / Icon on Line */}
            <div className={`absolute left-3 top-4 -translate-x-1/2 w-7 h-7 rounded-full flex items-center justify-center border-4 border-white shadow-sm transition-all duration-300 z-10 ${styles.dot}`}>
                {styles.icon}
            </div>

            {/* Date Label (Left of content) */}
            <div className="text-xs font-semibold text-gray-400 dark:text-gray-400 mb-1 ml-1 flex items-center gap-2">
                <span className={styles.text}>{formatShortDate(event.date)}</span>
                {isNext && <span className="bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 text-[10px] px-1.5 rounded font-bold uppercase">Sắp tới</span>}
                {event.status === 'completed' && <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-[10px] px-1.5 rounded font-bold uppercase">Đã xong</span>}
                {event.type === 'creation' && <span className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-[10px] px-1.5 rounded font-bold uppercase">Bắt đầu</span>}
            </div>

            {/* Content Card */}
            <div
                className={`rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden ${styles.bg} ${!isExpanded ? 'grayscale-[0.5] hover:grayscale-0' : ''}`}
                onClick={(e) => { e.stopPropagation(); onToggle(); }}
            >
                {/* Card Header (Always Visible) */}
                <div className="p-3 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full transition-colors ${getBgColorForType(event.type, isExpanded)}`}>
                            {getIconForType(event.type)}
                        </div>
                        <div>
                            <h4 className={`font-bold text-sm ${isExpanded ? 'text-gray-900 dark:text-white text-base' : 'text-gray-600 dark:text-gray-200'}`}>{event.title}</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{event.location}</p>
                        </div>
                    </div>
                    {/* Only show Chevron if not expanded, as expanded state uses flash/shadow/border to indicate active */}
                    {!isExpanded && <ChevronDownIcon className={`h-4 w-4 text-gray-400 transition-transform`} />}
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                    <div className="px-3 pb-3 pt-0 border-t border-dashed border-gray-200 mt-1 animate-fade-in bg-white rounded-b-xl">
                        <div className="pt-2">
                            {/* Time Info */}
                            <div className="mb-2">
                                <p className="font-semibold text-gray-500 mb-1 uppercase text-[10px]">Thời gian</p>
                                <p className="text-gray-800 flex items-center gap-1 text-xs">
                                    <ClockIcon className="h-3 w-3 text-gray-400" />
                                    {event.date.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
                                    {(event.startTime || event.endTime) && <span className="font-mono ml-1 font-bold">({formatTime(event.startTime)} - {formatTime(event.endTime)})</span>}
                                </p>
                            </div>

                            {/* NEW: External Link Button */}
                            {event.externalLink && (
                                <div className="mb-3">
                                    <a
                                        href={event.externalLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center gap-2 w-full py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg shadow-md hover:shadow-lg transform transition hover:-translate-y-0.5 font-bold text-xs"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <LinkIcon className="h-4 w-4" />
                                        {event.externalLinkLabel || 'Mở Link'}
                                    </a>
                                </div>
                            )}

                            {/* Basic Staff Info (If not in groups) */}
                            {event.staffInfo.length > 0 && !event.serviceGroups && (
                                <div className="mb-2">
                                    <p className="font-semibold text-gray-500 mb-1 uppercase text-[10px]">Ekip phụ trách</p>
                                    <div className="space-y-1">
                                        {event.staffInfo.map((s, i) => (
                                            <div key={i} className="flex items-center gap-1 text-gray-700 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 w-fit text-xs">
                                                <UserGroupIcon className="h-3 w-3 text-gray-400" />
                                                <span className="font-bold text-[10px] uppercase text-gray-500">{s.role}:</span> {s.name}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* NEW: Render Service Groups (Makeup, Photo) */}
                            {event.serviceGroups && event.serviceGroups.length > 0 && (
                                <div className="space-y-3">
                                    {event.serviceGroups.map((group, idx) => (
                                        <ServiceGroup key={idx} group={group} />
                                    ))}
                                </div>
                            )}

                            {/* Generic Details List */}
                            {(event.details.length > 0 || (event.itemsList && event.itemsList.length > 0)) && (
                                <div className="mt-2">
                                    <p className="font-semibold text-gray-500 mb-1 uppercase text-[10px]">Chi tiết khác</p>
                                    <ul className="list-disc list-inside text-gray-600 space-y-0.5 pl-1 text-xs">
                                        {event.details.map((d, i) => <li key={i}>{d}</li>)}
                                    </ul>
                                    {event.itemsList && event.itemsList.length > 0 && (
                                        <div className="mt-2 bg-gray-50 p-2 rounded border border-gray-100 text-xs">
                                            {event.itemsList.map((item, idx) => (
                                                <div key={idx} className="flex justify-between py-0.5 border-b border-gray-200 last:border-0 border-dashed">
                                                    <span>- {item.name}</span>
                                                    {item.note && <span className="text-[10px] text-gray-500 italic ml-2">{item.note}</span>}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Action Button */}
                            {event.action && event.actionLabel && (
                                <div className="text-right mt-3">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); event.action?.(); }}
                                        className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 transition-colors font-medium shadow-sm"
                                    >
                                        {event.actionLabel}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
