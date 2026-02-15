
import React from 'react';
import { Staff } from '../../../types';

interface OrgChartTeamMemberCardProps {
    staff: Staff;
    onImageClick: () => void;
}

const OrgChartTeamMemberCard: React.FC<OrgChartTeamMemberCardProps> = ({ staff, onImageClick }) => {

    // Determine visual style based on role
    // Determine visual style based on role
    const getCardStyle = (title: string) => {
        if (title === 'Freelancer') {
            return 'bg-purple-50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-700/50 ring-1 ring-purple-100 dark:ring-purple-900/20';
        }
        if (title === 'Học viên') {
            return 'bg-teal-50 dark:bg-teal-900/10 border-teal-200 dark:border-teal-700/50 ring-1 ring-teal-100 dark:ring-teal-900/20';
        }
        // Default for Official Staff / Leader
        return 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md';
    };

    const getRoleBadgeColor = (title: string) => {
        if (title === 'Freelancer') return 'text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50';
        if (title === 'Học viên') return 'text-teal-600 dark:text-teal-300 bg-teal-100 dark:bg-teal-900/50';
        if (title === 'Leader') return 'text-orange-600 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/50';
        return 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700';
    }

    return (
        <div className={`flex items-center space-x-3 p-3 rounded-lg border w-full transition-all hover:shadow-md ${getCardStyle(staff.title)}`}>
            <img
                src={staff.avatarUrl}
                alt={staff.name}
                className="w-12 h-12 rounded-full object-cover cursor-pointer border border-gray-200 dark:border-gray-600"
                onClick={onImageClick}
            />
            <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-gray-800 dark:text-gray-100 truncate">{staff.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${getRoleBadgeColor(staff.title)}`}>
                        {staff.title}
                    </span>
                    {staff.title !== 'Freelancer' && staff.title !== 'Học viên' && (
                        <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{staff.team}</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OrgChartTeamMemberCard;
