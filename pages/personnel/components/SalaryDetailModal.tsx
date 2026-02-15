
import React, { useState, useMemo } from 'react';
import { SalaryRecord, Staff, StaffRankConfig } from '../../../types';
import { useContracts, usePersonnel } from '../../../contexts/AppContext';
import { useFinancialContext } from '../../../contexts/FinancialContext';
import { useScheduleData } from '../../schedule/useScheduleData';
import { calculateMonthlyStaffSalary } from '../../../utils/financialUtils';
import { XMarkIcon, SearchIcon, ClockIcon, ExclamationTriangleIcon, CheckBadgeIcon, BanknotesIcon, CalendarDaysIcon, TrophyIcon } from '../../contracts/components/shared/Icons';
import { extractContractNameSuffix } from '../../../utils/textUtils';

interface SalaryDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    staffName: string;
    staffId?: number;
    month: string; // YYYY-MM
    salaryInfo: { base: number; allowance: number };
    actualRecords: SalaryRecord[];
    estimatedRecords: SalaryRecord[];
    staff?: Staff;
    isEmbedded?: boolean;
    onNavigateToProductSalary?: (staffId: string, month: string) => void;
    onNavigateToBonusPenalty?: (staffId: string, month: string, type: 'bonus' | 'penalty' | 'all') => void;
}

const SalaryDetailModal: React.FC<SalaryDetailModalProps> = ({
    isOpen, onClose, staffName, month, actualRecords, estimatedRecords, staff, isEmbedded = false, onNavigateToProductSalary, onNavigateToBonusPenalty
}) => {
    const { monthlyAdjustments, lateEarlyRequests, otRequests, leaveRequests, expenses, contracts } = useContracts();
    const { staffList, salaryRules } = usePersonnel();
    const { allEvents } = useScheduleData();
    const { manualBonusPenalties } = useFinancialContext();
    const [activeTab, setActiveTab] = useState<'payslip' | 'product' | 'bonus' | 'attendance'>('payslip');

    // Trạng thái xem Lương sản phẩm: Thực tế (Actual) vs Dự kiến (Estimated)
    const [productViewMode, setProductViewMode] = useState<'actual' | 'estimated'>('actual');
    const [contractFilter, setContractFilter] = useState('');

    const payroll = useMemo(() => {
        if (!staff) return null;
        return calculateMonthlyStaffSalary(
            staff, month, actualRecords, monthlyAdjustments,
            allEvents, lateEarlyRequests, otRequests, leaveRequests, contracts, staffList,
            salaryRules
        );
    }, [staff, month, actualRecords, monthlyAdjustments, allEvents, lateEarlyRequests, otRequests, leaveRequests, contracts, staffList, salaryRules]);

    const { otTotalAmount, otherBonusTotal } = useMemo(() => {
        if (!payroll) return { otTotalAmount: 0, otherBonusTotal: 0 };
        const otItem = payroll.bonusDetails.find(b => b.name === 'Tăng ca (OT)');
        const otVal = otItem ? otItem.amount : 0;
        const otherVal = payroll.bonusTotal - otVal;
        return { otTotalAmount: otVal, otherBonusTotal: otherVal };
    }, [payroll]);

    const isFreelancer = staff?.title === 'Freelancer';

    const paymentStatus = useMemo(() => {
        if (!staff) return { isPaid: false, amount: 0, date: null };
        const sourceId = `salary-${staff.id}-${month}`;
        const salaryExpense = expenses.find(e => e.sourceId === sourceId || (e.category === 'Lương' && e.description.includes(staff.name) && e.description.includes(month)));
        if (salaryExpense) {
            return {
                isPaid: salaryExpense.status === 'Đã thanh toán',
                amount: salaryExpense.paidAmount,
                date: salaryExpense.payments?.[0]?.date || salaryExpense.date
            };
        }
        return { isPaid: false, amount: 0, date: null };
    }, [expenses, staff, month]);

    // --- LOGIC LỌC & GỘP DỮ LIỆU SẢN PHẨM ---
    const staffEstimatedRecords = useMemo(() => {
        if (!staff || !estimatedRecords) return [];
        const [year, monthNum] = month.split('-').map(Number);
        return estimatedRecords.filter(r => {
            const rDate = new Date(r.date);
            return r.staffId === staff.id &&
                rDate.getFullYear() === year &&
                rDate.getMonth() + 1 === monthNum;
        });
    }, [staff, estimatedRecords, month]);

    const recordsToDisplay = useMemo(() => {
        return productViewMode === 'actual' ? (payroll?.productRecords || []) : staffEstimatedRecords;
    }, [productViewMode, payroll, staffEstimatedRecords]);

    const filteredProductRecords = useMemo(() => {
        if (!contractFilter.trim()) return recordsToDisplay;
        const lower = contractFilter.toLowerCase();
        return recordsToDisplay.filter(r =>
            r.contractId.toLowerCase().includes(lower) ||
            r.description.toLowerCase().includes(lower)
        ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [recordsToDisplay, contractFilter]);

    // Grouping Logic: Date -> Contract -> Records
    const groupedProductData = useMemo(() => {
        const groups: {
            date: string;
            dateRowSpan: number;
            contracts: {
                contractId: string;
                contractRowSpan: number;
                records: SalaryRecord[];
                suffix: string;
            }[]
        }[] = [];

        // 1. Group by Date
        const dateMap = new Map<string, SalaryRecord[]>();
        filteredProductRecords.forEach(r => {
            const d = new Date(r.date).toISOString().split('T')[0];
            if (!dateMap.has(d)) dateMap.set(d, []);
            dateMap.get(d)!.push(r);
        });

        // 2. Process Date Groups
        dateMap.forEach((dateRecords, date) => {
            const contractMap = new Map<string, SalaryRecord[]>();
            dateRecords.forEach(r => {
                if (!contractMap.has(r.contractId)) contractMap.set(r.contractId, []);
                contractMap.get(r.contractId)!.push(r);
            });

            const contractGroups: {
                contractId: string;
                contractRowSpan: number;
                records: SalaryRecord[];
                suffix: string;
            }[] = [];

            contractMap.forEach((recs, cId) => {
                const contract = contracts.find(c => c.id === cId);
                const suffix = extractContractNameSuffix(contract);
                contractGroups.push({
                    contractId: cId,
                    contractRowSpan: recs.length,
                    records: recs,
                    suffix
                });
            });

            groups.push({
                date,
                dateRowSpan: dateRecords.length,
                contracts: contractGroups
            });
        });

        return groups.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [filteredProductRecords, contracts]);

    if (!isOpen || !staff || !payroll) return null;

    const {
        baseSalary, allowance, productSalaryTotal, leaveDeduction,
        totalSalary: rawTotalSalary, dailyAttendance, bonusDetails, totalLeaveDays, unpaidDays
    } = payroll;

    // Adjust totalSalary to include manual bonus/penalties
    const adjustedTotalSalary = useMemo(() => {
        const [yr, mo] = month.split('-').map(Number);
        const manualForStaff = (manualBonusPenalties || []).filter(entry => {
            const d = entry.data || entry;
            if (d.staffId !== staff.id || !d.date) return false;
            const ed = new Date(d.date);
            return ed.getFullYear() === yr && ed.getMonth() + 1 === mo;
        });
        const manualBonusSum = manualForStaff.filter(e => (e.data || e).type === 'bonus').reduce((s, e) => s + ((e.data || e).amount || 0), 0);
        const manualPenaltySum = manualForStaff.filter(e => (e.data || e).type === 'penalty').reduce((s, e) => s + ((e.data || e).amount || 0), 0);
        return rawTotalSalary + manualBonusSum - manualPenaltySum;
    }, [rawTotalSalary, manualBonusPenalties, month, staff.id]);

    // --- XỬ LÝ CLICK: Chuyển tab ---
    const handleJumpToProductSalary = () => {
        if (onNavigateToProductSalary && staff) {
            onNavigateToProductSalary(String(staff.id), month);
            if (!isEmbedded) onClose();
        }
    };

    const tabBtnClass = (id: string) => `flex-1 py-3 px-2 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === id
        ? 'border-[var(--color-accent-600)] text-[var(--color-accent-600)] bg-[var(--color-accent-50)]/50'
        : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
        }`;

    const ModalWrapper = ({ children }: { children?: React.ReactNode }) => {
        if (isEmbedded) return <div className="h-full flex flex-col overflow-hidden">{children}</div>;
        return (
            <div className="fixed inset-0 bg-black/70 z-[100] flex justify-center items-center p-4 md:p-8" onClick={onClose}>
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden relative" onClick={e => e.stopPropagation()}>
                    <button onClick={onClose} className="absolute top-3 right-3 z-50 p-1.5 bg-gray-100 dark:bg-gray-700 rounded-full text-gray-500 hover:text-red-500 transition-colors shadow-sm">
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                    {children}
                </div>
            </div>
        );
    };

    // Tính tổng hiển thị ở tab Product (theo chế độ xem hiện tại)
    const currentProductTotal = recordsToDisplay.reduce((sum, r) => sum + r.amount, 0);

    return (
        <ModalWrapper>
            {/* HEADER */}
            <div className="px-4 py-2 border-b border-app bg-gray-50 dark:bg-gray-900 shrink-0 flex justify-between items-center h-14">
                <div className="flex items-center gap-3">
                    <img src={staff.avatarUrl} className="w-8 h-8 rounded-full object-cover border border-gray-300 shadow-sm" alt="" />
                    <div>
                        <h3 className="text-sm font-bold text-app-primary leading-tight">{staffName}</h3>
                        <div className="flex items-center gap-2 text-[10px] text-gray-500">
                            <span className="bg-gray-200 px-1 rounded">{staff.title}</span>
                            {(() => {
                                const rank = staff.rankId ? (salaryRules?.staffRanks || []).find((r: StaffRankConfig) => r.id === staff.rankId) : null;
                                return rank ? (
                                    <span className="bg-teal-100 text-teal-700 px-1.5 rounded flex items-center gap-0.5 font-bold">
                                        <TrophyIcon className="h-3 w-3" />{rank.name}
                                    </span>
                                ) : null;
                            })()}
                            <span>• Kỳ: {month.split('-')[1]}/{month.split('-')[0]}</span>
                        </div>
                    </div>
                </div>

                <div className={`px-2 py-1 rounded border flex items-center gap-2 ${paymentStatus.isPaid ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
                    <div className="text-right">
                        <p className={`text-[9px] uppercase font-bold ${paymentStatus.isPaid ? 'text-green-700' : 'text-amber-700'}`}>{paymentStatus.isPaid ? 'Đã nhận' : 'Chờ chi trả'}</p>
                        <p className={`text-xs font-mono font-black leading-none ${paymentStatus.isPaid ? 'text-green-600' : 'text-amber-600'}`}>
                            {paymentStatus.isPaid ? paymentStatus.amount?.toLocaleString() : adjustedTotalSalary.toLocaleString()} đ
                        </p>
                    </div>
                    {paymentStatus.isPaid ? <CheckBadgeIcon className="h-4 w-4 text-green-600" /> : <ClockIcon className="h-4 w-4 text-amber-500" />}
                </div>
            </div>

            <div className="flex border-b border-app bg-white dark:bg-gray-800 sticky top-0 z-10 overflow-x-auto hide-scrollbar shrink-0">
                <button className={tabBtnClass('payslip')} onClick={() => setActiveTab('payslip')}>Tóm tắt</button>
                <button className={tabBtnClass('product')} onClick={() => setActiveTab('product')}>Lương SP ({payroll?.productRecords.length})</button>
                <button className={tabBtnClass('bonus')} onClick={() => setActiveTab('bonus')}>Thưởng & Trợ cấp</button>
                {!isFreelancer && <button className={tabBtnClass('attendance')} onClick={() => setActiveTab('attendance')}>Công ({dailyAttendance.length})</button>}
            </div>

            <div className="p-4 overflow-y-auto flex-grow bg-gray-50/50 dark:bg-gray-900/30 custom-scrollbar min-h-[500px]">
                {activeTab === 'payslip' && (
                    <div className="space-y-4 animate-fade-in">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-app space-y-3">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b pb-1">Chi tiết thu nhập</h4>
                                <div className="space-y-2 text-sm">
                                    {!isFreelancer && (
                                        <>
                                            <div className="flex justify-between items-center"><span className="text-gray-500">Lương cứng</span><span className="font-mono font-bold text-gray-800 dark:text-gray-100">{baseSalary.toLocaleString()} đ</span></div>
                                            <div className="flex justify-between items-center"><span className="text-gray-500">Phụ cấp cố định</span><span className="font-mono font-bold text-green-600">+{allowance.toLocaleString()} đ</span></div>
                                        </>
                                    )}
                                    <div className="flex justify-between items-center">
                                        <span className="text-blue-600 font-medium">Lương sản phẩm (Thực tế)</span>
                                        <div className="flex items-center gap-2">
                                            {/* Link click để chuyển tab */}
                                            <span
                                                className={`font-mono font-bold text-blue-600 cursor-pointer hover:underline`}
                                                onClick={() => setActiveTab('product')}
                                                title="Xem chi tiết"
                                            >
                                                +{productSalaryTotal.toLocaleString()} đ
                                            </span>
                                        </div>
                                    </div>
                                    {!isFreelancer && (
                                        <div className="flex justify-between items-center">
                                            <span className="text-teal-600 font-medium">Lương OT</span>
                                            <span className="font-mono font-bold text-teal-600">+{otTotalAmount.toLocaleString()} đ</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center">
                                        <span className="text-purple-600 font-medium cursor-pointer hover:underline" onClick={() => setActiveTab('bonus')}>Thưởng & Khác</span>
                                        <span className="font-mono font-bold text-purple-600">+{otherBonusTotal.toLocaleString()} đ</span>
                                    </div>
                                    {(() => {
                                        const adj = monthlyAdjustments.find(a => a.staffId === staff.id && a.month === month);
                                        const penaltyAdj = adj && (adj as any).giamTru > 0 ? (adj as any).giamTru : 0;
                                        const [yr, mo] = month.split('-').map(Number);
                                        const manualPenaltyTotal = (manualBonusPenalties || [])
                                            .filter(e => { const d = e.data || e; return d.staffId === staff.id && d.type === 'penalty' && d.date && new Date(d.date).getFullYear() === yr && new Date(d.date).getMonth() + 1 === mo; })
                                            .reduce((s, e) => s + ((e.data || e).amount || 0), 0);
                                        const totalPenalty = leaveDeduction + penaltyAdj + manualPenaltyTotal;
                                        if (totalPenalty > 0) return (
                                            <div className="flex justify-between items-center pt-1 border-t border-dashed border-gray-200">
                                                <span className="text-red-500 font-medium cursor-pointer hover:underline" onClick={() => setActiveTab('bonus')}>Phạt & Giảm trừ</span>
                                                <span className="font-mono font-bold text-red-500">-{totalPenalty.toLocaleString()} đ</span>
                                            </div>
                                        );
                                        return null;
                                    })()}
                                    <div className="flex justify-between items-center pt-2 border-t-2 border-double border-app mt-1">
                                        <span className="text-base font-black text-gray-800 dark:text-white uppercase">Tổng thực nhận</span>
                                        <span className="text-xl font-mono font-black text-[var(--color-accent-600)]">{adjustedTotalSalary.toLocaleString()} đ</span>
                                    </div>
                                </div>
                            </div>

                            {/* Bank Info Card */}
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-app flex flex-col">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b pb-1 mb-2">Thông tin nhận lương</h4>
                                {staff.bankAccount ? (
                                    <div className="flex-grow flex flex-col justify-center space-y-3">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-gray-400 font-bold uppercase">Ngân hàng</span>
                                            <span className="font-bold text-gray-700 dark:text-gray-200">{staff.bankAccount.bankName}</span>
                                        </div>
                                        <div className="bg-blue-50/50 dark:bg-blue-900/20 p-2 rounded-lg border border-blue-100 dark:border-blue-900 text-center">
                                            <p className="text-[10px] text-blue-400 uppercase font-black mb-0.5">Số tài khoản</p>
                                            <p className="text-lg font-mono font-black text-blue-600 tracking-wider">{staff.bankAccount.accountNumber}</p>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-gray-400 font-bold uppercase">Chủ tài khoản</span>
                                            <span className="font-bold uppercase text-gray-700 dark:text-gray-200">{staff.bankAccount.accountHolder}</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-6 flex-grow flex flex-col justify-center"><ExclamationTriangleIcon className="h-8 w-8 text-amber-500 mx-auto mb-1" /><p className="text-xs text-gray-500">Chưa cập nhật ngân hàng.</p></div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'product' && (
                    <div className="space-y-3 animate-fade-in flex flex-col h-full">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                            <div className="relative flex-grow">
                                <SearchIcon className="h-4 w-4 text-gray-400 absolute left-2 top-2.5" />
                                <input
                                    type="text"
                                    placeholder="Tìm mã HĐ..."
                                    value={contractFilter}
                                    onChange={e => setContractFilter(e.target.value)}
                                    className="block w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                                />
                            </div>

                            {/* Tabs Actual vs Estimated */}
                            <div className="flex bg-gray-200 dark:bg-gray-700 rounded-lg p-0.5 border border-app">
                                <button
                                    onClick={() => setProductViewMode('actual')}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${productViewMode === 'actual' ? 'bg-white dark:bg-gray-600 shadow text-green-600' : 'text-gray-500'}`}
                                >
                                    <CheckBadgeIcon className="h-3 w-3" /> Thực tế
                                </button>
                                <button
                                    onClick={() => setProductViewMode('estimated')}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${productViewMode === 'estimated' ? 'bg-white dark:bg-gray-600 shadow text-blue-600' : 'text-gray-500'}`}
                                >
                                    <ClockIcon className="h-3 w-3" /> Dự kiến
                                </button>
                            </div>
                        </div>

                        {/* LINK TO FULL VIEW */}
                        {onNavigateToProductSalary && (
                            <button
                                onClick={handleJumpToProductSalary}
                                className="w-full text-center py-2 bg-blue-50 text-blue-600 text-xs font-bold rounded hover:bg-blue-100 mb-2 border border-blue-200"
                            >
                                Xem toàn bộ ở tab Lương Sản Phẩm &rarr;
                            </button>
                        )}

                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-app shadow-sm overflow-hidden flex-grow overflow-y-auto custom-scrollbar">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-gray-100 dark:bg-gray-900 text-gray-500 font-bold border-b border-app sticky top-0 z-10">
                                    <tr>
                                        <th className="px-4 py-3 w-[120px]">Ngày</th>
                                        <th className="px-4 py-3 w-[180px]">Hợp đồng</th>
                                        <th className="px-4 py-3">Mô tả công việc</th>
                                        <th className="px-4 py-3 text-right w-[120px]">Số tiền</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                    {groupedProductData.length > 0 ? (
                                        groupedProductData.map((dateGroup, dateIdx) => (
                                            <React.Fragment key={dateGroup.date}>
                                                {dateGroup.contracts.map((contractGroup, cIdx) => (
                                                    contractGroup.records.map((record, rIdx) => {
                                                        const isFirstOfDate = cIdx === 0 && rIdx === 0;
                                                        const isFirstOfContract = rIdx === 0;
                                                        const rowBgClass = dateIdx % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50/30 dark:bg-gray-900/20';

                                                        return (
                                                            <tr key={record.id} className={`${rowBgClass} hover:bg-blue-50 dark:hover:bg-blue-900/10`}>
                                                                {isFirstOfDate && (
                                                                    <td className="px-4 py-3 align-top font-mono font-medium text-gray-600 border-r border-app/50" rowSpan={dateGroup.dateRowSpan}>
                                                                        {new Date(dateGroup.date).toLocaleDateString('vi-VN')}
                                                                    </td>
                                                                )}
                                                                {isFirstOfContract && (
                                                                    <td className="px-4 py-3 align-top border-r border-app/50" rowSpan={contractGroup.contractRowSpan}>
                                                                        <div className="font-bold text-blue-600 dark:text-blue-400 font-mono text-xs">
                                                                            {contractGroup.contractId}
                                                                        </div>
                                                                        {contractGroup.suffix && (
                                                                            <div className="text-[10px] text-gray-400 italic mt-0.5 leading-tight">
                                                                                ({contractGroup.suffix})
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                )}
                                                                <td className="px-4 py-2 align-top text-gray-700 dark:text-gray-300">
                                                                    {record.description}
                                                                </td>
                                                                <td className={`px-4 py-2 align-top text-right font-mono font-bold ${productViewMode === 'actual' ? 'text-green-600' : 'text-blue-600'}`}>
                                                                    +{record.amount.toLocaleString()}
                                                                </td>
                                                            </tr>
                                                        );
                                                    })
                                                ))}
                                            </React.Fragment>
                                        ))
                                    ) : (
                                        <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic">Không có dữ liệu {productViewMode === 'actual' ? 'thực tế' : 'dự kiến'}.</td></tr>
                                    )}
                                </tbody>
                                {groupedProductData.length > 0 && (
                                    <tfoot className="bg-gray-50 dark:bg-gray-900 font-bold border-t border-app sticky bottom-0">
                                        <tr>
                                            <td colSpan={3} className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">TỔNG CỘNG:</td>
                                            <td className={`px-4 py-3 text-right font-mono text-sm ${productViewMode === 'actual' ? 'text-green-600' : 'text-blue-600'}`}>
                                                {currentProductTotal.toLocaleString()} đ
                                            </td>
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </div>
                )}

                {/* Bonus & Penalty Tab */}
                {activeTab === 'bonus' && (() => {
                    // Compute penalty details for this staff/month
                    const adj = monthlyAdjustments.find(a => a.staffId === staff.id && a.month === month);
                    const penaltyFromAdj = adj && (adj as any).giamTru > 0 ? (adj as any).giamTru : 0;

                    // Manual entries for this staff/month
                    const [yr, mo] = month.split('-').map(Number);
                    const manualForStaff = (manualBonusPenalties || []).filter(entry => {
                        const d = entry.data || entry;
                        if (d.staffId !== staff.id) return false;
                        if (!d.date) return false;
                        const ed = new Date(d.date);
                        return ed.getFullYear() === yr && ed.getMonth() + 1 === mo;
                    });
                    const manualBonuses = manualForStaff.filter(e => (e.data || e).type === 'bonus');
                    const manualPenalties = manualForStaff.filter(e => (e.data || e).type === 'penalty');
                    const totalManualBonus = manualBonuses.reduce((s, e) => s + ((e.data || e).amount || 0), 0);
                    const totalManualPenalty = manualPenalties.reduce((s, e) => s + ((e.data || e).amount || 0), 0);

                    return (
                        <div className="space-y-4 animate-fade-in">
                            {/* BONUSES */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-emerald-200 dark:border-emerald-900 overflow-hidden">
                                <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-100 flex justify-between items-center">
                                    <h4 className="font-bold text-emerald-800 dark:text-emerald-300 text-xs uppercase flex items-center gap-1"><BanknotesIcon className="h-4 w-4" /> Các khoản Thưởng</h4>
                                    <span className="font-mono font-black text-emerald-600 text-base">+{(otherBonusTotal + totalManualBonus).toLocaleString()} đ</span>
                                </div>
                                <div className="p-0">
                                    <table className="w-full text-xs">
                                        <tbody className="divide-y divide-emerald-50 dark:divide-gray-700">
                                            {bonusDetails.filter(b => b.name !== 'Tăng ca (OT)').map((item, idx) => (
                                                <tr key={`auto-${idx}`} className="hover:bg-emerald-50/50">
                                                    <td className="px-4 py-2 text-gray-700 dark:text-gray-300 font-medium">{item.name}</td>
                                                    <td className="px-4 py-2 text-right font-mono font-bold text-emerald-600">+{item.amount.toLocaleString()} đ</td>
                                                </tr>
                                            ))}
                                            {manualBonuses.map((entry, idx) => {
                                                const d = entry.data || entry;
                                                return (
                                                    <tr key={`mb-${idx}`} className="hover:bg-emerald-50/50 bg-emerald-50/30">
                                                        <td className="px-4 py-2 text-gray-700 dark:text-gray-300 font-medium">
                                                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1 rounded mr-1">✏️ Thủ công</span>
                                                            {d.reason}
                                                        </td>
                                                        <td className="px-4 py-2 text-right font-mono font-bold text-emerald-600">+{(d.amount || 0).toLocaleString()} đ</td>
                                                    </tr>
                                                );
                                            })}
                                            {bonusDetails.filter(b => b.name !== 'Tăng ca (OT)').length === 0 && manualBonuses.length === 0 && (
                                                <tr><td colSpan={2} className="p-4 text-center text-gray-400 italic">Không có khoản thưởng.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* OT */}
                            {otTotalAmount > 0 && (
                                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-teal-200 dark:border-teal-900 overflow-hidden">
                                    <div className="p-3 bg-teal-50 dark:bg-teal-900/20 border-b border-teal-100 flex justify-between items-center">
                                        <h4 className="font-bold text-teal-800 dark:text-teal-300 text-xs uppercase flex items-center gap-1"><ClockIcon className="h-4 w-4" /> Tăng ca (OT)</h4>
                                        <span className="font-mono font-black text-teal-600 text-base">+{otTotalAmount.toLocaleString()} đ</span>
                                    </div>
                                </div>
                            )}

                            {/* PENALTIES */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-red-200 dark:border-red-900 overflow-hidden">
                                <div className="p-3 bg-red-50 dark:bg-red-900/20 border-b border-red-100 flex justify-between items-center">
                                    <h4 className="font-bold text-red-800 dark:text-red-300 text-xs uppercase flex items-center gap-1"><ExclamationTriangleIcon className="h-4 w-4" /> Các khoản Phạt / Giảm trừ</h4>
                                    <span className="font-mono font-black text-red-600 text-base">-{(penaltyFromAdj + leaveDeduction + totalManualPenalty).toLocaleString()} đ</span>
                                </div>
                                <div className="p-0">
                                    <table className="w-full text-xs">
                                        <tbody className="divide-y divide-red-50 dark:divide-gray-700">
                                            {unpaidDays > 0 && (
                                                <tr className="hover:bg-red-50/50">
                                                    <td className="px-4 py-2 text-gray-700 dark:text-gray-300 font-medium">Trừ nghỉ không lương ({unpaidDays} ngày)</td>
                                                    <td className="px-4 py-2 text-right font-mono font-bold text-red-600">-{leaveDeduction.toLocaleString()} đ</td>
                                                </tr>
                                            )}
                                            {penaltyFromAdj > 0 && (
                                                <tr className="hover:bg-red-50/50">
                                                    <td className="px-4 py-2 text-gray-700 dark:text-gray-300 font-medium">Giảm trừ (Điều chỉnh)</td>
                                                    <td className="px-4 py-2 text-right font-mono font-bold text-red-600">-{penaltyFromAdj.toLocaleString()} đ</td>
                                                </tr>
                                            )}
                                            {manualPenalties.map((entry, idx) => {
                                                const d = entry.data || entry;
                                                return (
                                                    <tr key={`mp-${idx}`} className="hover:bg-red-50/50 bg-red-50/30">
                                                        <td className="px-4 py-2 text-gray-700 dark:text-gray-300 font-medium">
                                                            <span className="text-[10px] bg-red-100 text-red-700 px-1 rounded mr-1">✏️ Thủ công</span>
                                                            {d.reason}
                                                        </td>
                                                        <td className="px-4 py-2 text-right font-mono font-bold text-red-600">-{(d.amount || 0).toLocaleString()} đ</td>
                                                    </tr>
                                                );
                                            })}
                                            {unpaidDays === 0 && penaltyFromAdj === 0 && manualPenalties.length === 0 && (
                                                <tr><td colSpan={2} className="p-4 text-center text-gray-400 italic">Không có khoản phạt.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {activeTab === 'attendance' && (
                    <div className="space-y-3 animate-fade-in">
                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-app shadow-sm overflow-hidden">
                            <div className="p-3 bg-gray-50 dark:bg-gray-900/50 border-b border-app flex justify-between items-center">
                                <h4 className="font-bold text-gray-700 dark:text-gray-300 text-xs uppercase flex items-center gap-1">
                                    <ClockIcon className="h-4 w-4" /> Bảng chấm công
                                </h4>
                                <div className="text-xs text-gray-500">
                                    Nghỉ: <span className="font-bold text-red-500">{totalLeaveDays}</span> (Trừ lương: {unpaidDays} ngày)
                                </div>
                            </div>
                            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-gray-100 dark:bg-gray-700 text-gray-500 font-bold border-b border-app sticky top-0">
                                        <tr>
                                            <th className="px-3 py-2 w-24">Ngày</th>
                                            <th className="px-3 py-2 text-center w-20">Vào</th>
                                            <th className="px-3 py-2 text-center w-20">Ra</th>
                                            <th className="px-3 py-2 text-center">Trạng thái</th>
                                            <th className="px-3 py-2">Ghi chú</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {dailyAttendance.map((day, idx) => (
                                            <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                                <td className="px-3 py-2 font-mono text-gray-600 dark:text-gray-400">
                                                    {new Date(day.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', weekday: 'short' })}
                                                </td>
                                                <td className="px-3 py-2 text-center text-gray-500">{day.checkIn}</td>
                                                <td className="px-3 py-2 text-center text-gray-500">{day.checkOut}</td>
                                                <td className={`px-3 py-2 text-center font-bold ${day.colorClass}`}>
                                                    {day.status}
                                                </td>
                                                <td className="px-3 py-2 text-gray-500 italic truncate max-w-[150px]" title={day.note}>
                                                    {day.note}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ModalWrapper>
    );
};

export default SalaryDetailModal;
