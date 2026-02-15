
import React, { useState, useMemo } from 'react';
import { SalaryRecord, Staff } from '../../../types';
import { useContracts, usePersonnel } from '../../../contexts/AppContext'; // Update imports
import { useScheduleData } from '../../schedule/useScheduleData'; // Import schedule data
import PayslipModal from '../../personnel/components/PayslipModal';
import { BanknotesIcon, UserGroupIcon, CalendarDaysIcon } from '../../contracts/components/shared/Icons';
import { calculateMonthlyStaffSalary } from '../../../utils/financialUtils'; 

interface ConsolidatedPayrollProps {
    actualRecords: SalaryRecord[];
    estimatedRecords: SalaryRecord[];
    staffList: Staff[];
}

const StatCard: React.FC<{ label: string; value: string; colorClass: string; icon: React.ReactNode }> = ({ label, value, colorClass, icon }) => (
    <div className={`p-4 rounded-lg border ${colorClass} bg-white dark:bg-gray-800 shadow-sm flex items-center gap-4`}>
        <div className={`p-3 rounded-full bg-opacity-10 ${colorClass.replace('border-', 'bg-').replace('text-', 'text-')}`}>
            {icon}
        </div>
        <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</p>
            <p className={`text-xl font-bold ${colorClass.match(/text-[a-z]+-[0-9]+/)?.[0] || 'text-gray-800'}`}>{value}</p>
        </div>
    </div>
);

const ConsolidatedPayroll: React.FC<ConsolidatedPayrollProps> = ({ actualRecords, estimatedRecords, staffList }) => {
    const { contracts, monthlyAdjustments, lateEarlyRequests, otRequests, leaveRequests } = useContracts();
    const { salaryRules } = usePersonnel(); // Access rules from context
    const { allEvents } = useScheduleData(); // Get schedule data for attendance calculation

    const [selectedMonth, setSelectedMonth] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    });
    const [payslipModalData, setPayslipModalData] = useState<{ staff: Staff, month: string } | null>(null);

    const payrollData = useMemo(() => {
        // Filter out demo accounts
        const activeStaff = staffList.filter(s => s.id !== 999 && s.id !== 998);

        return activeStaff.map(staff => {
            // Use the SHARED Calculation Function with Schedule Data AND Dynamic Rules
            const payroll = calculateMonthlyStaffSalary(
                staff, 
                selectedMonth, 
                actualRecords, 
                monthlyAdjustments,
                allEvents, 
                lateEarlyRequests,
                otRequests,
                leaveRequests,
                contracts, 
                staffList,
                salaryRules // Pass dynamic rules here
            );

            return {
                staffId: staff.id,
                staffName: staff.name,
                baseSalary: payroll.baseSalary,
                allowance: payroll.allowance,
                productSalary: payroll.productSalaryTotal,
                adjustments: payroll.adjustmentsTotal, 
                deductions: payroll.deductions, 
                totalSalary: payroll.totalSalary
            };
        });
    }, [staffList, actualRecords, monthlyAdjustments, selectedMonth, allEvents, lateEarlyRequests, otRequests, leaveRequests, contracts, salaryRules]);

    // Calculate Grand Totals
    const grandTotals = useMemo(() => {
        return payrollData.reduce((acc, curr) => {
            acc.totalBase += curr.baseSalary;
            acc.totalProduct += curr.productSalary;
            acc.totalFinal += curr.totalSalary;
            return acc;
        }, { totalBase: 0, totalProduct: 0, totalFinal: 0 });
    }, [payrollData]);


    const handleViewDetails = (row: any) => {
        const staff = staffList.find(s => s.id === row.staffId);
        if (staff) {
             setPayslipModalData({ staff, month: selectedMonth });
        }
    };

    return (
        <div className="space-y-6">
            {payslipModalData && (
                <PayslipModal 
                    isOpen={!!payslipModalData} 
                    onClose={() => setPayslipModalData(null)} 
                    staff={payslipModalData.staff} 
                    month={payslipModalData.month}
                    actualRecords={actualRecords}
                />
            )}

            <div className="flex flex-col md:flex-row justify-between items-end gap-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex-shrink-0">
                <div>
                     <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Bảng Lương Tổng Hợp</h3>
                     <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="h-5 w-5 text-gray-500" />
                        <input 
                            type="month" 
                            value={selectedMonth} 
                            onChange={e => setSelectedMonth(e.target.value)} 
                            className="p-1.5 border rounded-md text-sm font-medium bg-gray-50 text-gray-900 border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                    label="Tổng Lương Cứng" 
                    value={`${grandTotals.totalBase.toLocaleString('vi-VN')} đ`} 
                    colorClass="border-gray-300 text-gray-600 bg-gray-50"
                    icon={<UserGroupIcon className="h-6 w-6 text-gray-500" />}
                />
                 <StatCard 
                    label="Tổng Lương Sản Phẩm" 
                    value={`${grandTotals.totalProduct.toLocaleString('vi-VN')} đ`} 
                    colorClass="border-blue-300 text-blue-600 bg-blue-50"
                    icon={<BanknotesIcon className="h-6 w-6 text-blue-500" />}
                />
                 <StatCard 
                    label="Tổng Thực Nhận (Toàn bộ)" 
                    value={`${grandTotals.totalFinal.toLocaleString('vi-VN')} đ`} 
                    colorClass="border-green-500 text-green-700 bg-green-50"
                    icon={<BanknotesIcon className="h-6 w-6 text-green-600" />}
                />
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-x-auto shadow-sm">
                <table className="w-full text-sm text-left text-gray-600 dark:text-gray-300">
                    <thead className="text-xs uppercase bg-gray-100 dark:bg-gray-700 text-gray-500 font-bold border-b border-gray-200 dark:border-gray-600">
                        <tr>
                            <th className="px-6 py-4 whitespace-nowrap">Nhân viên</th>
                            <th className="px-6 py-4 text-right whitespace-nowrap">Lương cứng</th>
                            <th className="px-6 py-4 text-right whitespace-nowrap">Phụ cấp</th>
                            <th className="px-6 py-4 text-right whitespace-nowrap">Lương SP</th>
                            <th className="px-6 py-4 text-right whitespace-nowrap">Thưởng/OT</th>
                            <th className="px-6 py-4 text-right whitespace-nowrap">Giảm trừ (Phạt)</th>
                            <th className="px-6 py-4 text-right bg-green-50 dark:bg-green-900/10 text-green-800 dark:text-green-300 font-bold border-l border-green-100 whitespace-nowrap">Thực nhận</th>
                            <th className="px-6 py-4 text-center whitespace-nowrap">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {payrollData.map(row => {
                             const staffProfile = staffList.find(s => s.id === row.staffId);
                             return (
                            <tr key={row.staffId} className="hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors group">
                                <td className="px-6 py-4 font-medium text-gray-900 dark:text-white cursor-pointer whitespace-nowrap" onClick={() => handleViewDetails(row)}>
                                    <div className="flex items-center gap-3">
                                        <img 
                                            src={staffProfile?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(row.staffName)}&background=random`} 
                                            alt={row.staffName}
                                            className="w-9 h-9 rounded-full object-cover border border-gray-200 shadow-sm"
                                        />
                                        <span className="group-hover:text-blue-600 transition-colors">{row.staffName}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right font-mono whitespace-nowrap">{row.baseSalary.toLocaleString('vi-VN')}</td>
                                <td className="px-6 py-4 text-right font-mono whitespace-nowrap">{row.allowance.toLocaleString('vi-VN')}</td>
                                
                                <td className="px-6 py-4 text-right font-mono font-semibold text-blue-600 cursor-pointer hover:underline whitespace-nowrap" onClick={() => handleViewDetails(row)}>{row.productSalary.toLocaleString('vi-VN')}</td>
                                <td className="px-6 py-4 text-right font-mono text-gray-500 whitespace-nowrap">{row.adjustments > 0 ? `+${row.adjustments.toLocaleString('vi-VN')}` : '-'}</td>
                                <td className="px-6 py-4 text-right font-mono text-red-500 whitespace-nowrap">{row.deductions > 0 ? `-${row.deductions.toLocaleString('vi-VN')}` : '-'}</td>
                                <td className="px-6 py-4 text-right font-mono font-bold text-lg text-green-600 bg-green-50/30 dark:bg-green-900/5 border-l border-green-50 whitespace-nowrap">{row.totalSalary.toLocaleString('vi-VN')}</td>
                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                    <button onClick={() => setPayslipModalData({ staff: staffList.find(s => s.id === row.staffId)!, month: selectedMonth })} className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded shadow-sm transition-colors">Xem phiếu</button>
                                </td>
                            </tr>
                        )})}
                    </tbody>
                </table>
                 {payrollData.length === 0 && <p className="text-center p-8 text-gray-500 italic">Không có dữ liệu lương cho tháng này.</p>}
            </div>
        </div>
    );
};

export default ConsolidatedPayroll;
