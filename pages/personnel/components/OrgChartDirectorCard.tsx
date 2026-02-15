import React from 'react';
import { Staff } from '../../../types';

interface OrgChartDirectorCardProps {
    staff: Staff;
    onImageClick: () => void;
}

const OrgChartDirectorCard: React.FC<OrgChartDirectorCardProps> = ({ staff, onImageClick }) => {
    const isDirector = staff.title === 'Giám Đốc';

    return (
        <div
            className="relative group cursor-pointer"
            onClick={onImageClick}
        >
            {/* Glow effect */}
            <div className={`absolute -inset-1 rounded-2xl blur-lg opacity-0 group-hover:opacity-60 transition-all duration-500 ${isDirector
                    ? 'bg-gradient-to-br from-amber-300 to-orange-400'
                    : 'bg-gradient-to-br from-violet-300 to-indigo-400'
                }`} />

            <div className={`relative flex items-center gap-4 px-6 py-4 rounded-2xl border backdrop-blur-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl ${isDirector
                    ? 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 border-amber-200/80 dark:border-amber-800/50'
                    : 'bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-950/40 dark:to-indigo-950/30 border-violet-200/80 dark:border-violet-800/50'
                }`}>
                {/* Avatar with ring */}
                <div className="relative flex-shrink-0">
                    <div className={`absolute -inset-1 rounded-full ${isDirector
                            ? 'bg-gradient-to-br from-amber-400 to-orange-500'
                            : 'bg-gradient-to-br from-violet-400 to-indigo-500'
                        }`} />
                    <img
                        src={staff.avatarUrl}
                        alt={staff.name}
                        className="relative w-16 h-16 rounded-full object-cover border-2 border-white dark:border-gray-800"
                    />
                    {/* Crown for Director */}
                    {isDirector && (
                        <span className="absolute -top-2 -right-1 text-base drop-shadow-md">👑</span>
                    )}
                </div>

                {/* Info */}
                <div className="min-w-0">
                    <p className="font-bold text-base text-gray-800 dark:text-white truncate">
                        {staff.name}
                    </p>
                    <p className={`text-sm font-semibold ${isDirector
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-violet-600 dark:text-violet-400'
                        }`}>
                        {staff.title}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-0.5 font-semibold">
                        Ban Giám Đốc
                    </p>
                </div>
            </div>
        </div>
    );
};

export default OrgChartDirectorCard;