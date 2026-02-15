import React from 'react';
import { Staff } from '../../../types';
import { UserGroupIcon } from '@heroicons/react/24/outline';

interface OrgChartTeamClusterProps {
    team: string;
    members: Staff[];
    onImageClick: (staff: Staff) => void;
}

// Team color palette mapping
const TEAM_COLORS: Record<string, { bg: string; border: string; badge: string; text: string; accent: string; glow: string }> = {
    'Sale': { bg: 'from-blue-50 to-sky-50 dark:from-blue-950/30 dark:to-sky-950/20', border: 'border-blue-200/60 dark:border-blue-800/40', badge: 'bg-blue-500', text: 'text-blue-700 dark:text-blue-300', accent: 'ring-blue-400', glow: 'from-blue-300 to-sky-300' },
    'Lễ Tân': { bg: 'from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/20', border: 'border-emerald-200/60 dark:border-emerald-800/40', badge: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', accent: 'ring-emerald-400', glow: 'from-emerald-300 to-teal-300' },
    'Photo': { bg: 'from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/20', border: 'border-violet-200/60 dark:border-violet-800/40', badge: 'bg-violet-500', text: 'text-violet-700 dark:text-violet-300', accent: 'ring-violet-400', glow: 'from-violet-300 to-purple-300' },
    'Makeup': { bg: 'from-rose-50 to-pink-50 dark:from-rose-950/30 dark:to-pink-950/20', border: 'border-rose-200/60 dark:border-rose-800/40', badge: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300', accent: 'ring-rose-400', glow: 'from-rose-300 to-pink-300' },
    'Hậu kỳ': { bg: 'from-fuchsia-50 to-violet-50 dark:from-fuchsia-950/30 dark:to-violet-950/20', border: 'border-fuchsia-200/60 dark:border-fuchsia-800/40', badge: 'bg-fuchsia-500', text: 'text-fuchsia-700 dark:text-fuchsia-300', accent: 'ring-fuchsia-400', glow: 'from-fuchsia-300 to-violet-300' },
};

const DEFAULT_COLORS = { bg: 'from-gray-50 to-slate-50 dark:from-gray-950/30 dark:to-slate-950/20', border: 'border-gray-200/60 dark:border-gray-700/40', badge: 'bg-gray-500', text: 'text-gray-700 dark:text-gray-300', accent: 'ring-gray-400', glow: 'from-gray-300 to-slate-300' };

const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[parts.length - 2].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
};

const TITLE_BADGES: Record<string, { label: string; color: string }> = {
    'Leader': { label: '★', color: 'bg-amber-400 text-white' },
    'Freelancer': { label: 'CTV', color: 'bg-purple-400 text-white' },
    'Học viên': { label: 'HV', color: 'bg-teal-400 text-white' },
};

const OrgChartTeamCluster: React.FC<OrgChartTeamClusterProps> = ({ team, members, onImageClick }) => {
    const colors = TEAM_COLORS[team] || DEFAULT_COLORS;
    const leader = members.find(m => m.title === 'Leader');
    const otherMembers = members.filter(m => m.title !== 'Leader');
    const isEmpty = members.length === 0;

    return (
        <div className="group/card relative">
            {/* Subtle glow on hover */}
            <div className={`absolute -inset-2 rounded-3xl bg-gradient-to-br ${colors.glow} opacity-0 group-hover/card:opacity-20 blur-xl transition-all duration-500`} />

            <div className={`relative bg-gradient-to-br ${colors.bg} rounded-2xl border ${colors.border} shadow-sm group-hover/card:shadow-lg transition-all duration-300 overflow-hidden ${isEmpty ? 'min-w-[140px]' : 'min-w-[180px]'}`}>
                {/* Team Header */}
                <div className="relative px-4 pt-4 pb-3">
                    <div className="flex items-center justify-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${colors.badge} shadow-sm`} />
                        <h4 className={`text-sm font-extrabold ${colors.text} tracking-wide`}>
                            {team}
                        </h4>
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold tabular-nums">
                            {members.length}
                        </span>
                    </div>
                    {/* Separator */}
                    <div className={`mt-2.5 h-px bg-gradient-to-r from-transparent via-current to-transparent opacity-15 ${colors.text}`} />
                </div>

                {/* Content */}
                <div className="px-4 pb-4">
                    {isEmpty ? (
                        <div className="flex flex-col items-center py-3 opacity-40">
                            <UserGroupIcon className="h-6 w-6 text-gray-400 mb-1" />
                            <span className="text-[10px] text-gray-400 italic font-medium">Chưa có thành viên</span>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {/* Leader section */}
                            {leader && (
                                <div
                                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white/60 dark:bg-white/5 border border-white/80 dark:border-white/10 cursor-pointer hover:bg-white dark:hover:bg-white/10 transition-colors group/leader"
                                    onClick={() => onImageClick(leader)}
                                >
                                    <div className="relative flex-shrink-0">
                                        <img
                                            src={leader.avatarUrl}
                                            alt={leader.name}
                                            className={`w-10 h-10 rounded-full object-cover ring-2 ${colors.accent} ring-offset-1 ring-offset-white dark:ring-offset-gray-900`}
                                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden'); }}
                                        />
                                        <div className={`hidden w-10 h-10 rounded-full ${colors.badge} bg-opacity-20 items-center justify-center text-xs font-bold ${colors.text}`}>
                                            {getInitials(leader.name)}
                                        </div>
                                        <span className="absolute -top-1 -right-1 bg-amber-400 text-white text-[7px] w-4 h-4 flex items-center justify-center rounded-full shadow-sm font-bold z-10">★</span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-gray-800 dark:text-white truncate group-hover/leader:text-indigo-600 dark:group-hover/leader:text-indigo-400 transition-colors">
                                            {leader.name}
                                        </p>
                                        <p className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wider">
                                            Leader
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Other members grid */}
                            {otherMembers.length > 0 && (
                                <div className="flex flex-wrap justify-center gap-2.5">
                                    {otherMembers.map(staff => {
                                        const badge = TITLE_BADGES[staff.title];
                                        return (
                                            <div
                                                key={staff.id}
                                                className="group/member relative flex flex-col items-center cursor-pointer"
                                                onClick={() => onImageClick(staff)}
                                            >
                                                {/* Avatar */}
                                                <div className="relative transition-transform duration-200 group-hover/member:scale-110 group-hover/member:-translate-y-0.5">
                                                    <img
                                                        src={staff.avatarUrl}
                                                        alt={staff.name}
                                                        className="w-9 h-9 rounded-full object-cover ring-2 ring-white dark:ring-gray-700 shadow-sm group-hover/member:ring-indigo-400 group-hover/member:shadow-md transition-all"
                                                        onError={(e) => {
                                                            (e.target as HTMLImageElement).style.display = 'none';
                                                            (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                                        }}
                                                    />
                                                    {/* Initials fallback */}
                                                    <div className={`hidden w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-700 items-center justify-center text-[10px] font-bold text-gray-500 ring-2 ring-white dark:ring-gray-700`}>
                                                        {getInitials(staff.name)}
                                                    </div>

                                                    {/* Role badge */}
                                                    {badge && (
                                                        <span className={`absolute -top-0.5 -right-0.5 ${badge.color} text-[6px] min-w-[14px] h-[14px] flex items-center justify-center rounded-full shadow-sm font-bold z-10 px-0.5`}>
                                                            {badge.label}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Name */}
                                                <span className="text-[9px] font-medium text-gray-500 dark:text-gray-400 mt-1 max-w-[56px] text-center leading-tight line-clamp-2 group-hover/member:text-gray-800 dark:group-hover/member:text-gray-200 transition-colors">
                                                    {staff.name.split(' ').slice(-2).join(' ')}
                                                </span>

                                                {/* Tooltip */}
                                                <div className="absolute bottom-full mb-2 opacity-0 group-hover/member:opacity-100 transition-all duration-200 pointer-events-none z-30 translate-y-1 group-hover/member:translate-y-0">
                                                    <div className="bg-gray-900/95 backdrop-blur-sm text-white text-[10px] px-2.5 py-1.5 rounded-lg shadow-xl whitespace-nowrap">
                                                        <p className="font-bold">{staff.name}</p>
                                                        <p className="text-gray-300 text-[9px]">{staff.title}</p>
                                                    </div>
                                                    {/* Arrow */}
                                                    <div className="w-2 h-2 bg-gray-900/95 rotate-45 mx-auto -mt-1" />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OrgChartTeamCluster;
