
import React, { useMemo } from 'react';
import { Staff } from '../../../types';
import { CakeIcon, BriefcaseIcon } from '@heroicons/react/24/outline'; // Assuming these icons exist or use substitutes

interface BirthdayAnniversaryWidgetProps {
    staffList: Staff[];
    currentMonth: number; // 0-11
}

const BirthdayAnniversaryWidget: React.FC<BirthdayAnniversaryWidgetProps> = ({ staffList, currentMonth }) => {
    const { birthdays, anniversaries } = useMemo(() => {
        const bdays: Staff[] = [];
        const annivs: { staff: Staff; years: number }[] = [];

        staffList.forEach(staff => {
            if (staff.dob) {
                const birthDate = new Date(staff.dob);
                if (birthDate.getMonth() === currentMonth) {
                    bdays.push(staff);
                }
            }
            if (staff.startDate) {
                const startDate = new Date(staff.startDate);
                if (startDate.getMonth() === currentMonth) {
                    const years = new Date().getFullYear() - startDate.getFullYear();
                    if (years > 0) {
                        annivs.push({ staff, years });
                    }
                }
            }
        });

        return { birthdays: bdays, anniversaries: annivs };
    }, [staffList, currentMonth]);

    if (birthdays.length === 0 && anniversaries.length === 0) return null;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 animate-fade-in">
            {/* Birthdays */}
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-pink-100 dark:border-pink-900/30">
                <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 bg-pink-100 text-pink-600 rounded-lg">
                        <CakeIcon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-100">Sinh Nhật Tháng {currentMonth + 1}</h3>
                </div>
                {birthdays.length > 0 ? (
                    <div className="space-y-3">
                        {birthdays.map(staff => (
                            <div key={staff.id} className="flex items-center gap-3 p-2 hover:bg-pink-50 dark:hover:bg-pink-900/20 rounded-lg transition-colors">
                                <img
                                    src={staff.avatarUrl || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(staff.name)}
                                    alt={staff.name}
                                    className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                                />
                                <div>
                                    <p className="text-sm font-bold text-gray-800 dark:text-gray-200">{staff.name}</p>
                                    <p className="text-xs text-pink-500 font-medium">
                                        {new Date(staff.dob!).getDate()}/{currentMonth + 1}
                                        <span className="text-gray-400 font-normal ml-1">• {staff.team}</span>
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-400 italic">Không có sinh nhật nào trong tháng này.</p>
                )}
            </div>

            {/* Work Anniversaries */}
            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-blue-100 dark:border-blue-900/30">
                <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                        <BriefcaseIcon className="h-5 w-5" />
                    </div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-100">Kỷ Niệm Làm Việc Tháng {currentMonth + 1}</h3>
                </div>
                {anniversaries.length > 0 ? (
                    <div className="space-y-3">
                        {anniversaries.map(({ staff, years }) => (
                            <div key={staff.id} className="flex items-center gap-3 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors">
                                <img
                                    src={staff.avatarUrl || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(staff.name)}
                                    alt={staff.name}
                                    className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
                                />
                                <div>
                                    <p className="text-sm font-bold text-gray-800 dark:text-gray-200">{staff.name}</p>
                                    <p className="text-xs text-blue-500 font-medium">
                                        {years} năm
                                        <span className="text-gray-400 font-normal ml-1">• {staff.team}</span>
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-400 italic">Không có kỷ niệm nào trong tháng này.</p>
                )}
            </div>
        </div>
    );
};

export default BirthdayAnniversaryWidget;
