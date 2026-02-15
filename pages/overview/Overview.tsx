
import React, { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { useScheduleData } from '../schedule/useScheduleData';
import { Team, Contract, ComboPackage, ProductProgressStatus } from '../../types';
import { useSalaryData } from '../personnel/useSalaryData';
import { ExclamationTriangleIcon, ClockIcon, UserGroupIcon, CalendarDaysIcon, CurrencyDollarIcon, XMarkIcon, ArrowRightStartOnRectangleIcon, CheckBadgeIcon } from '../../pages/contracts/components/shared/Icons';
import { extractContractNameSuffix } from '../../utils/textUtils';
import ContractDetailModal from '../contracts/components/ContractDetailModal';
import BirthdayAnniversaryWidget from './components/BirthdayAnniversaryWidget';

// --- Reusable Modal Component ---
const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; widthClass?: string }> = ({ title, onClose, children, widthClass = 'max-w-3xl' }) => (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
        <div className={`bg-app-card rounded-lg shadow-xl w-full ${widthClass} max-h-[80vh] flex flex-col`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center p-4 border-b border-app">
                <h3 className="text-xl font-bold text-app-primary">{title}</h3>
                <button onClick={onClose} className="text-app-secondary hover:text-app-primary text-2xl">&times;</button>
            </div>
            <div className="p-6 overflow-y-auto">
                {children}
            </div>
        </div>
    </div>
);

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactElement; onClick?: () => void; color?: string }> = ({ title, value, icon, onClick, color }) => (
    <div className={`bg-app-card p-6 rounded-lg shadow-md flex items-center space-x-4 ${onClick ? 'cursor-pointer hover:shadow-lg hover:scale-105 transition-transform' : ''}`} onClick={onClick}>
        <div className={`p-3 rounded-full ${color ? color.replace('text-', 'bg-').replace('600', '100') : 'bg-[var(--color-accent-100)]'}`}>
            {React.cloneElement<React.SVGProps<SVGSVGElement>>(icon, { className: `h-6 w-6 ${color || "text-[var(--color-accent-600)]"}` })}
        </div>
        <div>
            <p className="text-sm text-app-secondary">{title}</p>
            <p className="text-2xl font-bold text-app-primary">{value}</p>
        </div>
    </div>
);

// --- Alert Detail List Component ---
const AlertDetailList: React.FC<{
    contracts: Contract[];
    alertType: 'deadline' | 'missing_photo_makeup' | 'missing_reception_edit';
    subtype?: 'edited' | 'printed'; // New subtype for deadline
    onContractClick: (contract: Contract, focusField?: string) => void;
    onQuickComplete?: (contract: Contract) => void; // New handler for quick completion
}> = ({ contracts, alertType, subtype, onContractClick, onQuickComplete }) => {

    const getFocusField = (c: Contract): string | undefined => {
        const mainItem = c.items.find(i => i.type === 'Gói Combo');
        if (!mainItem) return undefined;
        const pkg = mainItem.item as ComboPackage;

        // Deadline Logic
        if (alertType === 'deadline') {
            if (subtype === 'printed') return 'productHandoverInfo.printedProductInfo.returnDate';
            return 'productHandoverInfo.editedPhotoInfo.returnDate';
        }

        // Helper to check Studio Shoot
        if (mainItem.shootDayInfo?.date) {
            const personnel = mainItem.shootDayInfo.personnel;
            if (alertType === 'missing_photo_makeup') {
                if (!personnel.Photo) return 'shootDayInfo.personnel.Photo';
                if (!personnel.Makeup && pkg.category !== 'Kỷ yếu') return 'shootDayInfo.personnel.Makeup'; // Simple check
            }
            if (alertType === 'missing_reception_edit') {
                if (!personnel['Lễ Tân']) return 'shootDayInfo.personnel.Lễ Tân';
            }
        }

        // Helper to check Event Days
        if (mainItem.studioWeddingDetails) {
            const { engagementDay, weddingDay } = mainItem.studioWeddingDetails;

            // Check Engagement
            if (engagementDay.date) {
                if (alertType === 'missing_photo_makeup') {
                    if (engagementDay.photography.useService && !engagementDay.photography.staffId) return 'engagementDay.photography.staffId';
                    if (engagementDay.makeup.useService && !engagementDay.makeup.staffId) return 'engagementDay.makeup.staffId';
                }
                if (alertType === 'missing_reception_edit') {
                    if (!engagementDay.receptionStaffId) return 'engagementDay.receptionStaffId';
                }
            }

            // Check Wedding
            if (weddingDay.date) {
                if (alertType === 'missing_photo_makeup') {
                    if (weddingDay.photography.useService && !weddingDay.photography.staffId) return 'weddingDay.photography.staffId';
                    if (weddingDay.makeup.useService && !weddingDay.makeup.staffId) return 'weddingDay.makeup.staffId';
                }
                if (alertType === 'missing_reception_edit') {
                    if (!weddingDay.receptionStaffId) return 'weddingDay.receptionStaffId';
                }
            }
        }

        // Helper to check Post Production
        if (alertType === 'missing_reception_edit') {
            if (!mainItem.productHandoverInfo?.assignedStaffId) return 'productHandoverInfo.assignedStaffId';
        }

        return undefined;
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-bold border-b border-app">
                    <tr>
                        <th className="p-3">Mã Hợp Đồng</th>
                        <th className="p-3">Tên Nhóm Zalo (Hậu tố)</th>
                        <th className="p-3 text-right">
                            {alertType === 'deadline' ? 'Hạn trả & Thao tác' : 'Thao tác'}
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-app">
                    {contracts.map(c => {
                        const suffix = extractContractNameSuffix(c);

                        let dateDisplay = '';
                        const mainItem = c.items.find(i => i.type === 'Gói Combo');

                        if (alertType === 'deadline' && mainItem?.productHandoverInfo) {
                            const d1 = mainItem.productHandoverInfo.editedPhotoInfo.returnDate;
                            const d2 = mainItem.productHandoverInfo.printedProductInfo.returnDate;
                            // Display logic based on subtype
                            if (subtype === 'printed') {
                                dateDisplay = d2 ? new Date(d2).toLocaleDateString('vi-VN') : '---';
                            } else {
                                dateDisplay = d1 ? new Date(d1).toLocaleDateString('vi-VN') : '---';
                            }
                        }

                        return (
                            <tr key={c.id} className="hover:bg-app-hover transition-colors group">
                                <td className="p-3">
                                    <button
                                        className="font-mono font-bold text-blue-600 group-hover:underline cursor-pointer text-left"
                                        onClick={() => {
                                            const focus = getFocusField(c);
                                            onContractClick(c, focus);
                                        }}
                                    >
                                        {c.id}
                                    </button>
                                </td>
                                <td className="p-3 font-medium text-app-primary">{suffix}</td>
                                <td className="p-3 text-right">
                                    {alertType === 'deadline' ? (
                                        <div className="flex items-center justify-end gap-3">
                                            <span className="font-mono text-red-500 font-bold">{dateDisplay}</span>
                                            {subtype === 'printed' && onQuickComplete && (
                                                <button
                                                    onClick={() => onQuickComplete(c)}
                                                    className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded shadow-sm transition-colors"
                                                    title="Xác nhận đã trả sản phẩm và hoàn tất"
                                                >
                                                    <CheckBadgeIcon className="h-3 w-3" /> Xác nhận đã trả
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => {
                                                const focus = getFocusField(c);
                                                onContractClick(c, focus);
                                            }}
                                            className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full hover:bg-blue-100 font-bold flex items-center gap-1 ml-auto"
                                        >
                                            <ArrowRightStartOnRectangleIcon className="h-3 w-3" />
                                            Xếp lịch ngay
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                    {contracts.length === 0 && (
                        <tr>
                            <td colSpan={3} className="p-4 text-center text-gray-400 italic">Không có dữ liệu.</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};


// New Props Interface
interface OverviewProps {
    dateRange: {
        startDate: Date;
        endDate: Date;
        label: string;
    };
}

const Overview: React.FC<OverviewProps> = ({ dateRange }) => {
    const { contracts, leaveRequests, fixedPayments, withdrawals, expenses, updateContract } = useContracts();
    const { staffList } = usePersonnel();
    const { allEvents } = useScheduleData();
    const { actualRecords, estimatedRecords } = useSalaryData();

    // Modal State
    const [modalContent, setModalContent] = useState<{ title: string; content: React.ReactNode; widthClass?: string } | null>(null);

    // Alert Detail Modal State (using separate state for clean rendering)
    const [alertDetailConfig, setAlertDetailConfig] = useState<{
        title: string,
        list: Contract[],
        type: 'deadline' | 'missing_photo_makeup' | 'missing_reception_edit',
        subtype?: 'edited' | 'printed'
    } | null>(null);

    // Contract Detail Modal State
    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [detailFocusField, setDetailFocusField] = useState<string | undefined>(undefined);

    const { startDate, endDate } = dateRange;

    // Derived Data
    const stats = useMemo(() => {
        // --- Management Alerts Logic (Global - Always Urgent) ---
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        const overdueEditedList: Contract[] = [];
        const overduePrintedList: Contract[] = [];
        const missingPhotoMakeupList: Contract[] = [];
        const missingReceptionEditList: Contract[] = [];

        contracts.forEach(c => {
            if (c.status === 'Đã hủy' || c.status === 'Hoàn thành') return;
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            // 1. Check Overdue Edit
            const editReturnDateStr = mainItem.productHandoverInfo?.editedPhotoInfo.returnDate;
            const editStatus = mainItem.productHandoverInfo?.productHandoverStatus;
            const isEditDone = ['Đã nhận kiểm tra ok', 'Bàn giao khách hàng ok', 'Sửa OK Chờ gửi in', 'Đã gửi xưởng in'].includes(editStatus || '');

            if (editReturnDateStr && !isEditDone) {
                const d = new Date(editReturnDateStr); d.setHours(0, 0, 0, 0);
                if (d < now) overdueEditedList.push(c);
            }

            // 2. Check Overdue Print
            const printReturnDateStr = mainItem.productHandoverInfo?.printedProductInfo.returnDate;
            const printStatus = mainItem.productHandoverInfo?.productHandoverStatus;
            const hasPrints = (mainItem.item as any)?.productInfo?.includedPrints?.length > 0 || (mainItem.productHandoverInfo?.printedProductInfo?.addedProducts?.length || 0) > 0;
            const isPrintDone = printStatus === 'Bàn giao khách hàng ok';

            if (hasPrints && printReturnDateStr && !isPrintDone) {
                const d = new Date(printReturnDateStr); d.setHours(0, 0, 0, 0);
                if (d < now) overduePrintedList.push(c);
            }

            // 3. Check Missing Personnel
            let isMissingPM = false;
            let isMissingRE = false;

            const isDateUpcoming = (dateStr?: string) => {
                if (!dateStr) return false;
                const d = new Date(dateStr); d.setHours(0, 0, 0, 0);
                return d >= now;
            };

            // A. Check Shoot Day
            if (mainItem.shootDayInfo?.date && isDateUpcoming(mainItem.shootDayInfo.date)) {
                if (!mainItem.shootDayInfo.personnel.Photo || !mainItem.shootDayInfo.personnel.Makeup) isMissingPM = true;
                if (!mainItem.shootDayInfo.personnel['Lễ Tân']) isMissingRE = true;
            }

            // B. Check Engagement Day
            const engDay = mainItem.studioWeddingDetails?.engagementDay;
            if (engDay && engDay.date && isDateUpcoming(engDay.date)) {
                if (engDay.photography.useService && !engDay.photography.staffId) isMissingPM = true;
                if (engDay.makeup.useService && !engDay.makeup.staffId) isMissingPM = true;
                if (!engDay.receptionStaffId) isMissingRE = true;
            }

            // C. Check Wedding Day
            const wedDay = mainItem.studioWeddingDetails?.weddingDay;
            if (wedDay && wedDay.date && isDateUpcoming(wedDay.date)) {
                if (wedDay.photography.useService && !wedDay.photography.staffId) isMissingPM = true;
                if (wedDay.makeup.useService && !wedDay.makeup.staffId) isMissingPM = true;
                if (!wedDay.receptionStaffId) isMissingRE = true;
            }

            // D. Check Post Production
            if (!mainItem.productHandoverInfo?.assignedStaffId) isMissingRE = true;

            if (isMissingPM) missingPhotoMakeupList.push(c);
            if (isMissingRE) missingReceptionEditList.push(c);
        });

        // --- Stats Filtered by Date Range ---
        const contractsInPeriod = contracts.filter(c => {
            const creationDate = new Date(c.creationDate);
            return creationDate >= startDate && creationDate <= endDate;
        });

        const topSalesperson = (contractsInPeriod.length > 0 && staffList.length > 0) ? staffList.map(staff => ({
            staff,
            count: contractsInPeriod.filter(c => c.paymentHistory[0]?.recipientId === staff.id).length
        })).reduce((prev, current) => (prev.count > current.count) ? prev : current) : null;

        const biggestContract = contractsInPeriod.length > 0 ? contractsInPeriod.reduce((prev, current) => (prev.finalAmount > current.finalAmount) ? prev : current) : null;

        const contractsByDay = new Map<string, number>();
        contractsInPeriod.forEach(c => {
            const dateStr = new Date(c.creationDate).toISOString().split('T')[0];
            contractsByDay.set(dateStr, (contractsByDay.get(dateStr) || 0) + 1);
        });

        let busiestDay: { date: string, count: number } | null = null;
        if (contractsByDay.size > 0) {
            const [date, count] = [...contractsByDay.entries()].reduce((max, current) => current[1] > max[1] ? current : max);
            busiestDay = { date, count };
        }

        // --- Schedule Stats (Upcoming relative to TODAY, not selected range) ---
        const todayDate = new Date();
        const sevenDaysFromNow = new Date(todayDate);
        sevenDaysFromNow.setDate(todayDate.getDate() + 7);
        const upcomingWeekEvents = allEvents.filter(e => {
            const eventDate = new Date(e.date + 'T00:00:00');
            return eventDate >= todayDate && eventDate < sevenDaysFromNow;
        });

        // --- Revenue Stats (Based on Range) ---
        const contractValueInPeriod = contractsInPeriod.reduce((sum, c) => sum + c.finalAmount, 0);
        const actualRevenueInPeriod = contracts.flatMap(c => c.paymentHistory)
            .filter(p => {
                const paymentDate = new Date(p.date);
                return paymentDate >= startDate && paymentDate <= endDate;
            })
            .reduce((sum, p) => sum + p.amount, 0);

        // --- Personnel Stats ---
        const upcomingLeave = leaveRequests.filter(r => {
            const lStart = new Date(r.startDate + 'T00:00:00');
            return r.status === 'Đã duyệt' && lStart >= startDate && lStart <= endDate;
        });

        // --- Chart Data Generation ---
        const getChartData = () => {
            const data = [];
            const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            // If range > 60 days, group by month. Else by day.
            const isMonthlyView = diffDays > 60;

            if (isMonthlyView) {
                const current = new Date(startDate);
                current.setDate(1); // Start at first of month

                while (current <= endDate) {
                    const monthStart = new Date(current.getFullYear(), current.getMonth(), 1);
                    const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0);
                    monthEnd.setHours(23, 59, 59, 999);

                    const label = `T${current.getMonth() + 1}/${current.getFullYear()}`;

                    const periodContracts = contracts.filter(c => {
                        const d = new Date(c.creationDate);
                        return d >= monthStart && d <= monthEnd;
                    });
                    const periodRevenue = contracts.flatMap(c => c.paymentHistory).filter(p => {
                        const d = new Date(p.date);
                        return d >= monthStart && d <= monthEnd;
                    }).reduce((sum, p) => sum + p.amount, 0);

                    data.push({ name: label, 'Hợp đồng': periodContracts.length, 'Doanh thu': periodRevenue / 1000000 });

                    current.setMonth(current.getMonth() + 1);
                }
            } else {
                // Daily View
                for (let i = 0; i <= diffDays; i++) {
                    const day = new Date(startDate);
                    day.setDate(startDate.getDate() + i);

                    const dayStart = new Date(day); dayStart.setHours(0, 0, 0, 0);
                    const dayEnd = new Date(day); dayEnd.setHours(23, 59, 59, 999);

                    const label = `${day.getDate()}/${day.getMonth() + 1}`;

                    const periodContracts = contracts.filter(c => {
                        const d = new Date(c.creationDate);
                        return d >= dayStart && d <= dayEnd;
                    });
                    const periodRevenue = contracts.flatMap(c => c.paymentHistory).filter(p => {
                        const d = new Date(p.date);
                        return d >= dayStart && d <= dayEnd;
                    }).reduce((sum, p) => sum + p.amount, 0);

                    data.push({ name: label, 'Hợp đồng': periodContracts.length, 'Doanh thu': periodRevenue / 1000000 });
                }
            }
            return data;
        };

        const estimatedProductSalaryByStaff = estimatedRecords.reduce((acc, record) => {
            const recordDate = new Date(record.date);
            if (recordDate >= startDate && recordDate <= endDate) {
                acc[record.staffId] = (acc[record.staffId] || 0) + record.amount;
            }
            return acc;
        }, {} as Record<number, number>);

        const salaryByTeamData = staffList.reduce((acc, staff) => {
            if (!acc[staff.team]) {
                acc[staff.team] = { name: staff.team, 'Lương cơ bản': 0, 'Phụ cấp': 0, 'Lương SP Dự kiến': 0 };
            }
            acc[staff.team]['Lương cơ bản'] += staff.salary.base;
            acc[staff.team]['Phụ cấp'] += staff.salary.allowance;
            acc[staff.team]['Lương SP Dự kiến'] += estimatedProductSalaryByStaff[staff.id] || 0;
            return acc;
        }, {} as Record<string, any>);

        // --- Actual Cash Balance ---
        const actualProductSalaryThisPeriod = actualRecords
            .filter(r => new Date(r.date) >= startDate && new Date(r.date) <= endDate)
            .reduce((sum, r) => sum + r.amount, 0);

        const baseSalaryAndAllowanceThisPeriod = staffList.reduce((sum, s) => sum + s.salary.base + s.salary.allowance, 0); // Approx monthly

        const fixedCostsThisPeriod = fixedPayments.reduce((sum, p) => sum + p.amount, 0); // Approx monthly

        const adHocExpensesThisPeriod = expenses
            .filter(e => {
                const expenseDate = new Date(e.date);
                return expenseDate >= startDate && expenseDate <= endDate;
            })
            .reduce((sum, e) => sum + e.amount, 0);

        const withdrawalsThisPeriod = withdrawals
            .filter(w => {
                const withdrawalDate = new Date(w.date);
                return withdrawalDate >= startDate && withdrawalDate <= endDate;
            })
            .reduce((sum, w) => sum + w.amount, 0);

        const totalActualCostsThisPeriod = actualProductSalaryThisPeriod + baseSalaryAndAllowanceThisPeriod + fixedCostsThisPeriod + adHocExpensesThisPeriod;
        const actualCashBalance = actualRevenueInPeriod - totalActualCostsThisPeriod - withdrawalsThisPeriod;

        return {
            contractsInPeriod,
            topSalesperson,
            biggestContract,
            busiestDay,
            upcomingWeekEvents,
            contractValueInPeriod,
            actualRevenueInPeriod,
            upcomingLeave,
            chartData: getChartData(),
            salaryByTeamData: Object.values(salaryByTeamData),
            estimatedProductSalaryByStaff,
            actualCashBalance,
            // Alerts
            alerts: {
                overdueEdited: overdueEditedList,
                overduePrinted: overduePrintedList,
                missingPhotoMakeup: missingPhotoMakeupList,
                missingReceptionEdit: missingReceptionEditList
            }
        };
    }, [contracts, staffList, allEvents, leaveRequests, actualRecords, estimatedRecords, fixedPayments, withdrawals, expenses, startDate, endDate]);

    // Modals
    const openContractsModal = () => setModalContent({
        title: `Tổng quan Hợp đồng (${dateRange.label})`,
        content: (
            <div className="space-y-4 text-sm">
                <p><strong>Tổng số hợp đồng mới:</strong> {stats.contractsInPeriod.length}</p>
                <div><strong>Nhân viên chốt nhiều nhất:</strong> {stats.topSalesperson?.staff.name || 'N/A'} ({stats.topSalesperson?.count || 0} hợp đồng)</div>
                <div>
                    <strong>Ngày kí nhiều hợp đồng nhất:</strong>
                    {stats.busiestDay
                        ? ` ${new Date(stats.busiestDay.date + 'T00:00:00').toLocaleDateString('vi-VN')} (${stats.busiestDay.count} hợp đồng)`
                        : ' N/A'}
                </div>
                <div><strong>Hợp đồng giá trị lớn nhất:</strong> {stats.biggestContract ? `${stats.biggestContract.id} (${stats.biggestContract.customerInfo.name}) - ${stats.biggestContract.finalAmount.toLocaleString('vi-VN')} đ` : 'N/A'}</div>
            </div>
        )
    });

    const openRevenueModal = () => setModalContent({
        title: `Tổng quan Doanh thu (${dateRange.label})`,
        content: (
            <div className="space-y-4 text-sm">
                <div>
                    <p className="font-bold">Doanh thu theo Hợp đồng</p>
                    <p className="text-xl font-mono text-green-600">{stats.contractValueInPeriod.toLocaleString('vi-VN')} đ</p>
                    <p className="text-xs text-app-secondary">Tổng giá trị các hợp đồng được tạo trong khoảng thời gian này.</p>
                </div>
                <div>
                    <p className="font-bold">Doanh thu Thực tế (Thực thu)</p>
                    <p className="text-xl font-mono text-blue-600">{stats.actualRevenueInPeriod.toLocaleString('vi-VN')} đ</p>
                    <p className="text-xs text-app-secondary">Tổng số tiền nhận được từ các lần thanh toán trong khoảng thời gian này.</p>
                </div>
            </div>
        )
    });

    // Team Salary Detail Modal
    const openTeamSalaryModal = (team: Team) => {
        const teamMembers = staffList.filter(s => s.team === team);
        setModalContent({
            title: `Chi tiết Quỹ lương Team ${team} (${dateRange.label})`,
            widthClass: 'max-w-3xl',
            content: (
                <div className="text-sm">
                    <table className="w-full text-left">
                        <thead className="bg-app-bg/50">
                            <tr>
                                <th className="p-2">Nhân viên</th>
                                <th className="p-2 text-right">Lương cơ bản</th>
                                <th className="p-2 text-right">Phụ cấp</th>
                                <th className="p-2 text-right">Lương SP Dự kiến</th>
                                <th className="p-2 text-right font-bold">Tổng Dự kiến</th>
                            </tr>
                        </thead>
                        <tbody>
                            {teamMembers.map(staff => {
                                const estimatedSalary = stats.estimatedProductSalaryByStaff[staff.id] || 0;
                                const totalEstimated = staff.salary.base + staff.salary.allowance + estimatedSalary;
                                return (
                                    <tr key={staff.id} className="border-b border-app">
                                        <td className="p-2 font-medium">{staff.name}</td>
                                        <td className="p-2 text-right font-mono">{staff.salary.base.toLocaleString('vi-VN')} đ</td>
                                        <td className="p-2 text-right font-mono">{staff.salary.allowance.toLocaleString('vi-VN')} đ</td>
                                        <td className="p-2 text-right font-mono">{estimatedSalary.toLocaleString('vi-VN')} đ</td>
                                        <td className="p-2 text-right font-mono font-bold">{(totalEstimated).toLocaleString('vi-VN')} đ</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )
        });
    };

    const handleContractClick = (contract: Contract, focusField?: string) => {
        setSelectedContract(contract);
        setDetailFocusField(focusField);
        setAlertDetailConfig(null); // Close the list modal
    };

    // --- QUICK ACTION HANDLER ---
    const handleQuickCompleteContract = (contract: Contract) => {
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');

        if (mainItem && mainItem.productHandoverInfo) {
            const now = new Date().toISOString();

            // Update Status
            mainItem.productHandoverInfo.productHandoverStatus = 'Bàn giao khách hàng ok';

            // Add History
            if (!mainItem.productHandoverInfo.progressHistory) mainItem.productHandoverInfo.progressHistory = [];
            mainItem.productHandoverInfo.progressHistory.push({
                status: 'Bàn giao khách hàng ok',
                date: now,
                user: 'System (Quick Action)'
            });

            // Log Edit History
            updatedContract.editHistory.push({
                date: now,
                user: 'System',
                team: 'System',
                field: 'Xử lý nhanh (Overview)',
                oldValue: '...',
                newValue: 'Bàn giao khách hàng ok'
            });

            updateContract(updatedContract);

            // Alert user
            alert(`Đã cập nhật Hợp đồng ${contract.id}: Bàn giao khách hàng OK.`);
            setAlertDetailConfig(null); // Close list
        }
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setSelectedContract(updatedContract);
    };

    return (
        <div className="space-y-8 animate-fade-in">
            {modalContent && <Modal title={modalContent.title} onClose={() => setModalContent(null)} widthClass={modalContent.widthClass}>{modalContent.content}</Modal>}

            {/* ALERT DETAIL MODAL */}
            {alertDetailConfig && (
                <Modal title={alertDetailConfig.title} onClose={() => setAlertDetailConfig(null)} widthClass="max-w-3xl">
                    <AlertDetailList
                        contracts={alertDetailConfig.list}
                        alertType={alertDetailConfig.type}
                        subtype={alertDetailConfig.subtype}
                        onContractClick={handleContractClick}
                        onQuickComplete={handleQuickCompleteContract}
                    />
                </Modal>
            )}

            {/* CONTRACT DETAIL MODAL (Opens on top of everything) */}
            {selectedContract && (
                <ContractDetailModal
                    contract={selectedContract}
                    onClose={() => { setSelectedContract(null); setDetailFocusField(undefined); }}
                    onUpdateContract={handleUpdateContract}
                    initialFocusField={detailFocusField}
                />
            )}

            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-app-primary">Tổng Quan Vận Hành</h2>
            </div>

            {/* Management Alerts Block */}
            <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                    <ExclamationTriangleIcon className="h-5 w-5 text-red-600" />
                    <h3 className="font-bold text-red-800 dark:text-red-200 uppercase text-sm">Cảnh báo Vận hành (Cần xử lý ngay)</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div
                        className="bg-white dark:bg-gray-800 p-3 rounded shadow-sm border border-red-100 dark:border-red-900/50 cursor-pointer hover:shadow-md transition-all hover:scale-105"
                        onClick={() => setAlertDetailConfig({ title: 'Quá hạn Trả ảnh sửa', list: stats.alerts.overdueEdited, type: 'deadline', subtype: 'edited' })}
                    >
                        <p className="text-xs text-gray-500 font-bold uppercase">Quá hạn Trả ảnh sửa</p>
                        <p className={`text-xl font-black ${stats.alerts.overdueEdited.length > 0 ? 'text-red-600' : 'text-green-500'}`}>{stats.alerts.overdueEdited.length}</p>
                    </div>
                    <div
                        className="bg-white dark:bg-gray-800 p-3 rounded shadow-sm border border-red-100 dark:border-red-900/50 cursor-pointer hover:shadow-md transition-all hover:scale-105"
                        onClick={() => setAlertDetailConfig({ title: 'Quá hạn Trả ảnh in', list: stats.alerts.overduePrinted, type: 'deadline', subtype: 'printed' })}
                    >
                        <p className="text-xs text-gray-500 font-bold uppercase">Quá hạn Trả ảnh in</p>
                        <p className={`text-xl font-black ${stats.alerts.overduePrinted.length > 0 ? 'text-red-600' : 'text-green-500'}`}>{stats.alerts.overduePrinted.length}</p>
                    </div>
                    <div
                        className="bg-white dark:bg-gray-800 p-3 rounded shadow-sm border border-red-100 dark:border-red-900/50 cursor-pointer hover:shadow-md transition-all hover:scale-105"
                        onClick={() => setAlertDetailConfig({ title: 'Thiếu phân công (Photo/Makeup)', list: stats.alerts.missingPhotoMakeup, type: 'missing_photo_makeup' })}
                    >
                        <p className="text-xs text-gray-500 font-bold uppercase">Thiếu phân công (Photo/Makeup)</p>
                        <p className={`text-xl font-black ${stats.alerts.missingPhotoMakeup.length > 0 ? 'text-orange-500' : 'text-green-500'}`}>
                            {stats.alerts.missingPhotoMakeup.length}
                        </p>
                    </div>
                    <div
                        className="bg-white dark:bg-gray-800 p-3 rounded shadow-sm border border-red-100 dark:border-red-900/50 cursor-pointer hover:shadow-md transition-all hover:scale-105"
                        onClick={() => setAlertDetailConfig({ title: 'Thiếu phân công (Lễ tân/Hậu kỳ)', list: stats.alerts.missingReceptionEdit, type: 'missing_reception_edit' })}
                    >
                        <p className="text-xs text-gray-500 font-bold uppercase">Thiếu phân công (Lễ tân/Hậu kỳ)</p>
                        <p className={`text-xl font-black ${stats.alerts.missingReceptionEdit.length > 0 ? 'text-orange-500' : 'text-green-500'}`}>
                            {stats.alerts.missingReceptionEdit.length}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <StatCard title="Hợp đồng mới" value={stats.contractsInPeriod.length.toString()} icon={<ClockIcon className="h-5 w-5" />} color="text-blue-600" onClick={openContractsModal} />
                <StatCard title="Lịch tuần tới" value={stats.upcomingWeekEvents.length.toString()} icon={<CalendarDaysIcon className="h-5 w-5" />} color="text-purple-600" />
                <StatCard title="Doanh thu thực tế" value={`${(stats.actualRevenueInPeriod / 1000000).toFixed(1)} tr`} icon={<CurrencyDollarIcon className="h-5 w-5" />} color="text-green-600" onClick={openRevenueModal} />
                <StatCard title="Số dư thực tế" value={`${(stats.actualCashBalance / 1000000).toFixed(1)} tr`} icon={<CurrencyDollarIcon className="h-5 w-5" />} color="text-teal-600" />
                <StatCard title="Nhân sự" value={staffList.length.toString()} icon={<UserGroupIcon className="h-5 w-5" />} color="text-orange-600" />
            </div>

            {/* Birthday & Anniversary Widget */}
            <BirthdayAnniversaryWidget staffList={staffList} currentMonth={new Date().getMonth()} />

            <div className="bg-app-card p-6 rounded-lg shadow-md">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-semibold text-app-primary">Biểu đồ Tăng trưởng ({dateRange.label})</h3>
                </div>
                <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                        <LineChart data={stats.chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.3)" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis yAxisId="left" />
                            <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" label={{ value: 'Triệu VNĐ', angle: -90, position: 'insideRight' }} />
                            <Tooltip formatter={(value, name) => name === 'Doanh thu' ? `${(value as number).toFixed(2)} tr` : value} />
                            <Legend />
                            <Line yAxisId="left" type="monotone" dataKey="Hợp đồng" stroke="var(--color-accent-600)" activeDot={{ r: 8 }} strokeWidth={2} />
                            <Line yAxisId="right" type="monotone" dataKey="Doanh thu" stroke="#82ca9d" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="bg-app-card p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-app-primary">Quỹ Lương Dự kiến ({dateRange.label})</h3>
                <div style={{ width: '100%', height: 350 }}>
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} debounce={200}>
                        <BarChart data={stats.salaryByTeamData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.3)" />
                            <XAxis dataKey="name" />
                            <YAxis tickFormatter={(value) => `${value / 1000000}tr`} />
                            <Tooltip formatter={(value) => `${(value as number).toLocaleString('vi-VN')} đ`} />
                            <Legend />
                            <Bar dataKey="Lương cơ bản" stackId="a" fill="var(--color-accent-600)" onClick={(data) => openTeamSalaryModal(data.name as Team)} cursor="pointer" />
                            <Bar dataKey="Phụ cấp" stackId="a" fill="#82ca9d" onClick={(data) => openTeamSalaryModal(data.name as Team)} cursor="pointer" />
                            <Bar dataKey="Lương SP Dự kiến" stackId="a" fill="#8884d8" onClick={(data) => openTeamSalaryModal(data.name as Team)} cursor="pointer" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default Overview;
