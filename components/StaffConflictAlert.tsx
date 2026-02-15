
import React, { useMemo } from 'react';
import { useScheduleData } from '../pages/schedule/useScheduleData';
import { ExclamationTriangleIcon } from '../pages/contracts/components/shared/Icons';

interface StaffConflictAlertProps {
    staffId: number | undefined | string;
    date: string | undefined;
    excludeContractId?: string; // ID của hợp đồng hiện tại để tránh báo trùng với chính nó
}

const StaffConflictAlert: React.FC<StaffConflictAlertProps> = ({ staffId, date, excludeContractId }) => {
    const { allEvents } = useScheduleData();

    const conflicts = useMemo(() => {
        if (!staffId || !date) return [];
        
        const targetStaffId = Number(staffId);
        // Normalize date for comparison
        const checkDate = new Date(date).toISOString().split('T')[0];

        return allEvents.filter(event => {
            // 1. Check Date match
            const eventDateStr = new Date(event.date).toISOString().split('T')[0];
            if (eventDateStr !== checkDate) return false;

            // 2. Check Staff match
            const hasStaff = event.staff.some(s => s.id === targetStaffId);
            if (!hasStaff) return false;

            // 3. Exclude current contract (Self)
            // Note: event.contractId might be the contract ID.
            if (excludeContractId && event.contractId === excludeContractId) return false;

            // 4. Ignore "Trả ảnh gốc" deadline events as they are tasks, not physical presence
            if (event.type === 'KPI / Hạn chót') return false;

            return true;
        });
    }, [allEvents, staffId, date, excludeContractId]);

    if (conflicts.length === 0) return null;

    return (
        <div className="mt-2 p-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-md text-xs animate-fade-in">
            <div className="flex items-center gap-2 mb-1 text-orange-700 dark:text-orange-300 font-bold">
                <ExclamationTriangleIcon className="h-4 w-4" />
                <span>Cảnh báo trùng lịch ({conflicts.length}):</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-orange-800 dark:text-orange-200">
                {conflicts.map(c => (
                    <li key={c.id}>
                        <span className="font-semibold">
                            {c.startTime ? `${c.startTime} - ${c.endTime || '?'}` : 'Cả ngày'}
                        </span>
                        : {c.title} 
                        {c.customerName && <span className="text-orange-600 dark:text-orange-400"> ({c.customerName})</span>}
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default StaffConflictAlert;
