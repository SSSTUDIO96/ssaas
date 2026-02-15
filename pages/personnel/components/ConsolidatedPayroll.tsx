
import React, { useState, useMemo } from 'react';
import { SalaryRecord, Staff } from '../../../types';
import { useContracts, usePersonnel } from '../../../contexts/AppContext';
import { useFinancialContext } from '../../../contexts/FinancialContext';
import { useScheduleData } from '../../schedule/useScheduleData';
import SalaryDetailModal from '../../personnel/components/SalaryDetailModal';
import { BanknotesIcon, UserGroupIcon, CalendarDaysIcon, XMarkIcon } from '../../contracts/components/shared/Icons';
import { calculateMonthlyStaffSalary } from '../../../utils/financialUtils';

interface ConsolidatedPayrollProps {
    actualRecords: SalaryRecord[];
    estimatedRecords: SalaryRecord[];
    staffList: Staff[];
    onNavigateToProductSalary: (staffId: string, month: string) => void;
    // NEW: Handler for bonus/penalty navigation
    onNavigateToBonusPenalty: (staffId: string, month: string, type: 'bonus' | 'penalty' | 'all') => void;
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

const ConsolidatedPayroll: React.FC<ConsolidatedPayrollProps> = ({
    actualRecords,
    estimatedRecords,
    staffList,
    onNavigateToProductSalary,
    onNavigateToBonusPenalty
}) => {
    const { contracts, monthlyAdjustments, lateEarlyRequests, otRequests, leaveRequests } = useContracts();
    const { salaryRules } = usePersonnel();
    const { allEvents } = useScheduleData();
    const { manualBonusPenalties } = useFinancialContext();

    const [selectedMonth, setSelectedMonth] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    });
    const [payslipModalData, setPayslipModalData] = useState<{ staff: Staff, month: string } | null>(null);

    const payrollData = useMemo(() => {
        const activeStaff = staffList.filter(s => s.id !== 999 && s.id !== 998);
        const [yr, mo] = selectedMonth.split('-').map(Number);

        return activeStaff.map(staff => {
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
                salaryRules
            );

            // Manual bonus/penalty for this staff/month
            const manualForStaff = (manualBonusPenalties || []).filter(entry => {
                const d = entry.data || entry;
                if (d.staffId !== staff.id || !d.date) return false;
                const ed = new Date(d.date);
                return ed.getFullYear() === yr && ed.getMonth() + 1 === mo;
            });
            const manualBonusSum = manualForStaff.filter(e => (e.data || e).type === 'bonus').reduce((s, e) => s + ((e.data || e).amount || 0), 0);
            const manualPenaltySum = manualForStaff.filter(e => (e.data || e).type === 'penalty').reduce((s, e) => s + ((e.data || e).amount || 0), 0);

            return {
                staffId: staff.id,
                staffName: staff.name,
                baseSalary: payroll.baseSalary,
                allowance: payroll.allowance,
                productSalary: payroll.productSalaryTotal,
                adjustments: payroll.adjustmentsTotal + manualBonusSum,

                deductionsTotal: payroll.deductions + manualPenaltySum,

                totalSalary: payroll.totalSalary + manualBonusSum - manualPenaltySum
            };
        });
    }, [staffList, actualRecords, monthlyAdjustments, selectedMonth, allEvents, lateEarlyRequests, otRequests, leaveRequests, contracts, salaryRules, manualBonusPenalties]);

    const grandTotals = useMemo(() => {
        return payrollData.reduce((acc, curr) => {
            acc.totalBase += curr.baseSalary;
            acc.totalProduct += curr.productSalary;
            acc.totalFinal += curr.totalSalary;
            return acc;
        }, { totalBase: 0, totalProduct: 0, totalFinal: 0 });
    }, [payrollData]);

    const handleViewPayslip = (row: any) => {
        const staff = staffList.find(s => s.id === row.staffId);
        if (staff) {
            setPayslipModalData({ staff, month: selectedMonth });
        }
    };

    // Drill-down handlers: Sử dụng selectedMonth hiện tại của component này
    const handleViewProductDetails = (row: any) => {
        onNavigateToProductSalary(String(row.staffId), selectedMonth);
    };

    const handleViewBonusDetails = (row: any) => {
        // Navigate to Bonus tab for this user/month
        onNavigateToBonusPenalty(String(row.staffId), selectedMonth, 'bonus');
    };

    const handleViewDeductionDetails = (row: any) => {
        // Navigate to Penalty tab for this user/month
        onNavigateToBonusPenalty(String(row.staffId), selectedMonth, 'penalty');
    };

    return (
        <div className="space-y-6">
            {payslipModalData && (
                <SalaryDetailModal
                    isOpen={!!payslipModalData}
                    onClose={() => setPayslipModalData(null)}
                    staffName={payslipModalData.staff.name}
                    staffId={payslipModalData.staff.id}
                    month={payslipModalData.month}
                    salaryInfo={payslipModalData.staff.salary}
                    actualRecords={actualRecords}
                    estimatedRecords={estimatedRecords}
                    staff={payslipModalData.staff}
                    onNavigateToProductSalary={(sid, m) => onNavigateToProductSalary(String(sid), m)}
                    onNavigateToBonusPenalty={(sid, m, t) => onNavigateToBonusPenalty(String(sid), m, t)}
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
                        <span className="text-xs text-gray-400 italic ml-2">* Dữ liệu hiển thị theo tháng được chọn</span>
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
                                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white cursor-pointer whitespace-nowrap" onClick={() => handleViewPayslip(row)}>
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

                                    {/* Product Salary - Clickable */}
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleViewProductDetails(row); }}
                                            className={`font-mono font-bold hover:underline ${row.productSalary > 0 ? 'text-blue-600 cursor-pointer' : 'text-gray-400 cursor-default'}`}
                                            disabled={row.productSalary === 0}
                                            title={`Xem chi tiết Lương SP tháng ${selectedMonth}`}
                                        >
                                            {row.productSalary.toLocaleString('vi-VN')}
                                        </button>
                                    </td>

                                    {/* Bonus - Clickable */}
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleViewBonusDetails(row); }}
                                            className={`font-mono font-bold hover:underline ${row.adjustments > 0 ? 'text-purple-600 cursor-pointer' : 'text-gray-400 cursor-default'}`}
                                            disabled={row.adjustments === 0}
                                            title={`Xem chi tiết Thưởng tháng ${selectedMonth}`}
                                        >
                                            {row.adjustments > 0 ? `+${row.adjustments.toLocaleString('vi-VN')}` : '-'}
                                        </button>
                                    </td>

                                    {/* Deductions - Clickable */}
                                    <td className="px-6 py-4 text-right whitespace-nowrap">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleViewDeductionDetails(row); }}
                                            className={`font-mono font-bold hover:underline ${row.deductionsTotal > 0 ? 'text-red-600 cursor-pointer' : 'text-gray-400 cursor-default'}`}
                                            disabled={row.deductionsTotal === 0}
                                            title={`Xem chi tiết Phạt tháng ${selectedMonth}`}
                                        >
                                            {row.deductionsTotal > 0 ? `-${row.deductionsTotal.toLocaleString('vi-VN')}` : '-'}
                                        </button>
                                    </td>

                                    <td className="px-6 py-4 text-right font-mono font-bold text-lg text-green-600 bg-green-50/30 dark:bg-green-900/5 border-l border-green-50 whitespace-nowrap">{row.totalSalary.toLocaleString('vi-VN')}</td>
                                    <td className="px-6 py-4 text-center whitespace-nowrap">
                                        <button onClick={() => handleViewPayslip(row)} className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded shadow-sm transition-colors">Xem phiếu</button>
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
                {payrollData.length === 0 && <p className="text-center p-8 text-gray-500 italic">Không có dữ liệu lương cho tháng này.</p>}
            </div>
        </div>
    );
};

export default ConsolidatedPayroll;
