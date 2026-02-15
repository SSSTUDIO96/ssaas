import React, { useMemo } from 'react';
import { Staff, Team, Title } from '../../../types';
import OrgChartDirectorCard from './OrgChartDirectorCard';
import OrgChartTeamCluster from './OrgChartTeamCluster';
import { usePersonnel, useSettings } from '../../../contexts/AppContext';

interface OrgChartProps {
    staffList: Staff[];
    onImageClick: (staff: Staff) => void;
}

const OrgChart: React.FC<OrgChartProps> = ({ staffList, onImageClick }) => {
    const { salaryRules } = usePersonnel();
    const { teams: settingsTeamConfigs } = useSettings();
    const { directors, groupedAndSortedTeams } = useMemo(() => {
        // --- FILTER DEMO ACCOUNTS ---
        const activeStaffList = staffList.filter(s => s.id !== 999 && s.id !== 998);

        const titleOrder: Record<Title, number> = {
            'Giám Đốc': 1,
            'Phó giám đốc': 2,
            'Leader': 3,
            'Nhân viên': 4,
            'Freelancer': 5,
            'Học viên': 6,
            'Khách hàng': 7,
            'Administrator': 8
        };

        const directors = activeStaffList
            .filter(s => s.title === 'Giám Đốc' || s.title === 'Phó giám đốc')
            .sort((a, b) => titleOrder[a.title] - titleOrder[b.title] || a.name.localeCompare(b.name));

        const otherStaff = activeStaffList.filter(s => s.title !== 'Giám Đốc' && s.title !== 'Phó giám đốc');

        const groupedByTeam = otherStaff.reduce((acc, staff) => {
            const team = staff.team?.trim();
            if (!team || ['System', 'Khách hàng'].includes(team)) return acc;

            if (!acc[team]) {
                acc[team] = [];
            }
            acc[team].push(staff);
            return acc;
        }, {} as Record<string, Staff[]>);

        // Include empty teams from enabledSalaryTeams and SettingsContext teams
        const enabledTeams = salaryRules?.enabledSalaryTeams || [];
        const settingsTeamNames = (settingsTeamConfigs || []).map((t: any) => t.name).filter(Boolean);
        const allExtraTeams = Array.from(new Set([...enabledTeams, ...settingsTeamNames]));
        for (const team of allExtraTeams) {
            const t = team?.trim();
            if (t && !['System', 'Khách hàng', 'Administrator'].includes(t) && !groupedByTeam[t]) {
                groupedByTeam[t] = [];
            }
        }

        Object.values(groupedByTeam).forEach(teamMembers => {
            (teamMembers as Staff[]).sort((a, b) => titleOrder[a.title] - titleOrder[b.title]);
        });

        return { directors, groupedAndSortedTeams: groupedByTeam };
    }, [staffList, salaryRules, settingsTeamConfigs]);

    const teamOrder = useMemo(() => {
        const teams = Object.keys(groupedAndSortedTeams);
        const configOrder = (settingsTeamConfigs || []).map((t: any) => t.name);

        return teams.sort((a, b) => {
            const idxA = configOrder.indexOf(a);
            const idxB = configOrder.indexOf(b);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.localeCompare(b);
        });
    }, [groupedAndSortedTeams, settingsTeamConfigs]);

    const totalStaff = useMemo(() =>
        staffList.filter(s => s.id !== 999 && s.id !== 998 && !['System', 'Khách hàng'].includes(s.team || '')).length,
        [staffList]);

    return (
        <div className="flex flex-col items-center py-6 relative">
            {/* Background decoration */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-100/30 dark:bg-indigo-900/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-100/30 dark:bg-violet-900/10 rounded-full blur-3xl" />
            </div>

            {/* Stats bar */}
            <div className="relative mb-8 flex items-center gap-6 px-6 py-2.5 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-full border border-gray-200/50 dark:border-gray-700/50 shadow-sm">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Tổ chức
                    </span>
                </div>
                <div className="h-4 w-px bg-gray-200 dark:bg-gray-600" />
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    <strong className="text-gray-800 dark:text-white">{totalStaff}</strong> thành viên
                </span>
                <div className="h-4 w-px bg-gray-200 dark:bg-gray-600" />
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                    <strong className="text-gray-800 dark:text-white">{teamOrder.length}</strong> phòng ban
                </span>
            </div>

            {/* 1. DIRECTORS */}
            {directors.length > 0 && (
                <div className="relative mb-6 z-10">
                    <div className="flex flex-wrap justify-center gap-4">
                        {directors.map(staff => (
                            <OrgChartDirectorCard
                                key={staff.id}
                                staff={staff}
                                onImageClick={() => onImageClick(staff)}
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Connector: Director → Teams */}
            {directors.length > 0 && teamOrder.length > 0 && (
                <div className="relative w-full flex flex-col items-center mb-4 z-0">
                    {/* Vertical line from directors */}
                    <div className="w-px h-10 bg-gradient-to-b from-gray-300 to-gray-200 dark:from-gray-600 dark:to-gray-700" />
                    {/* Junction dot */}
                    <div className="w-3 h-3 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 shadow-md shadow-indigo-200 dark:shadow-indigo-900/50 ring-2 ring-white dark:ring-gray-800" />
                    {/* Horizontal line across */}
                    <div className="w-full max-w-6xl relative h-px mt-0">
                        <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gray-300 dark:via-gray-600 to-transparent" />
                    </div>
                </div>
            )}

            {/* 2. TEAMS GRID */}
            <div className="relative grid gap-4 w-full px-4 pt-4"
                style={{
                    gridTemplateColumns: `repeat(${teamOrder.length}, minmax(0, 1fr))`,
                }}
            >
                {teamOrder.map((team, idx) => (
                    <div key={team} className="relative flex flex-col items-center"
                        style={{ animationDelay: `${idx * 80}ms` }}
                    >
                        {/* Vertical connector from horizontal line */}
                        {directors.length > 0 && (
                            <div className="w-px h-5 bg-gradient-to-b from-gray-300 to-gray-200 dark:from-gray-600 dark:to-gray-700 mb-1" />
                        )}

                        <OrgChartTeamCluster
                            team={team}
                            members={groupedAndSortedTeams[team] || []}
                            onImageClick={onImageClick}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
};

export default OrgChart;
