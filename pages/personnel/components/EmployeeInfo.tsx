
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Staff, Title, Contract, Team, SalaryRecord, StaffRankConfig, RankHistoryRecord } from '../../../types';
import EditableField from '../../../components/EditableField';
import { TITLES, VIETNAM_BANKS, TEAMS } from '../../../constants';
import { useAuth } from '../../../contexts/AuthContext';
import CurrencyInput from '../../../components/CurrencyInput';
import { getAllowanceForDate, calculateMonthlyStaffSalary } from '../../../utils/financialUtils';
import { useContracts, useInventory, usePersonnel, useSettings } from '../../../contexts/AppContext';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { useScheduleData, FormattedEvent } from '../../schedule/useScheduleData';
import { useSalaryData } from '../useSalaryData';
import { ExclamationTriangleIcon, CheckCircleIcon, BanknotesIcon, ArchiveBoxIcon, CurrencyDollarIcon, UserGroupIcon, PencilIcon, ClockIcon, StarIcon, TrophyIcon, BriefcaseIcon, XMarkIcon, ShieldCheckIcon } from '../../contracts/components/shared/Icons';
import { uploadImage } from '../../../services/uploadService';

interface EmployeeInfoProps {
    staffList: Staff[];
    onUpdateStaff: (staff: Staff) => void;
    onImageClick: (staff: Staff) => void;
}

// --- Helper: Check Time Overlap ---
const isTimeOverlap = (start1: Date, end1: Date, start2: Date, end2: Date) => {
    return start1 < end2 && start2 < end1;
};

// --- NEW: Offboarding / Graduation / Termination Modal ---
const OffboardingModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    leavingStaff: Staff;
    staffList: Staff[];
    contracts: Contract[];
    onConfirm: (updates: Map<string, any>, finalStats: any) => void; // Added finalStats param
}> = ({ isOpen, onClose, leavingStaff, staffList, contracts, onConfirm }) => {
    const { allEvents } = useScheduleData();
    const { actualRecords, estimatedRecords } = useSalaryData();
    const { monthlyAdjustments, leaveRequests, lateEarlyRequests, otRequests } = useContracts();
    const { salaryRules } = usePersonnel(); // Import rules

    const [step, setStep] = useState<1 | 2>(1); // 1: Handover, 2: Settlement
    const [reassignments, setReassignments] = useState<Record<string, number | undefined>>({});

    // 1. Find Future Events
    const futureEvents = useMemo(() => {
        const now = new Date();
        return allEvents.filter(e => {
            const eventDate = new Date(e.date + (e.startTime ? `T${e.startTime}` : 'T00:00:00'));
            // Check if staff is assigned
            const isAssigned = e.staff.some(s => s.id === leavingStaff.id);
            // Check if future
            return isAssigned && eventDate > now && e.contractId; // Only reassign contract events
        }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [allEvents, leavingStaff.id]);

    // 2. Calculate Stats & Salary (For Step 2)
    const finalStats = useMemo(() => {
        // Tenure
        const start = new Date(leavingStaff.startDate || new Date());
        const end = new Date();
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const daysWorked = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // Jobs Completed
        const jobsCompleted = actualRecords.filter(r => r.staffId === leavingStaff.id).length;

        // 5-Star Rating
        let total5Stars = 0;
        let totalRatedJobs = 0;
        contracts.forEach(c => {
            // Check if staff involved based on payment history or assignment (simplified)
            // Using actualRecords is more accurate for past jobs
            if (c.feedback) {
                const wasInvolved = actualRecords.some(r => r.contractId === c.id && r.staffId === leavingStaff.id);
                if (wasInvolved) {
                    totalRatedJobs++;
                    if (c.feedback.rating === 5 || c.feedback.staffRatings?.[leavingStaff.id] === 5) {
                        total5Stars++;
                    }
                }
            }
        });
        const ratingRatio = totalRatedJobs > 0 ? ((total5Stars / totalRatedJobs) * 100).toFixed(1) : 0;

        // Current Month Salary
        const currentMonthKey = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}`;
        const payroll = calculateMonthlyStaffSalary(
            leavingStaff,
            currentMonthKey,
            actualRecords,
            monthlyAdjustments,
            allEvents,
            lateEarlyRequests,
            otRequests,
            leaveRequests,
            contracts,
            staffList,
            salaryRules // PASS DYNAMIC RULES
        );

        return {
            daysWorked,
            jobsCompleted,
            total5Stars,
            ratingRatio,
            payroll,
            monthLabel: `${end.getMonth() + 1}/${end.getFullYear()}`,
            // Data to be frozen
            frozenData: {
                daysWorked,
                jobsCompleted,
                total5Stars,
                ratingRatio,
                lastTitle: leavingStaff.title
            }
        };
    }, [leavingStaff, actualRecords, contracts, allEvents, monthlyAdjustments, salaryRules]);

    useEffect(() => {
        if (isOpen && futureEvents.length === 0) {
            setStep(2);
        }
    }, [isOpen, futureEvents.length]);

    const getAvailableStaffForEvent = (event: FormattedEvent) => {
        const eventStart = new Date(event.date + (event.startTime ? `T${event.startTime}` : 'T00:00:00'));
        // Default duration 1 hour if not specified, just for overlap check point
        const eventEnd = event.endTime
            ? new Date(event.date + `T${event.endTime}`)
            : new Date(eventStart.getTime() + 60 * 60 * 1000);

        return staffList.filter(s => {
            if (s.id === leavingStaff.id) return false; // Exclude self
            if (s.account?.isActive === false) return false; // Exclude inactive
            if (s.team !== leavingStaff.team && s.title !== 'Giám Đốc' && s.title !== 'Phó giám đốc') return false; // Must be same team or Director

            // Check overlap
            const hasConflict = allEvents.some(otherE => {
                if (!otherE.staff.some(st => st.id === s.id)) return false;
                const otherStart = new Date(otherE.date + (otherE.startTime ? `T${otherE.startTime}` : 'T00:00:00'));
                const otherEnd = otherE.endTime
                    ? new Date(otherE.date + `T${otherE.endTime}`)
                    : new Date(otherStart.getTime() + 60 * 60 * 1000);

                return isTimeOverlap(eventStart, eventEnd, otherStart, otherEnd);
            });

            return !hasConflict;
        }).map(s => ({ value: String(s.id), label: `${s.name} (${s.title})` }));
    };

    const handleConfirm = () => {
        // Build real contract updates from reassignments
        const updates = new Map<string, Contract>();
        Object.entries(reassignments).forEach(([eventId, newStaffId]) => {
            if (!newStaffId) return;
            const event = futureEvents.find(e => e.id === eventId);
            if (!event || !event.contractId) return;
            const contract = contracts.find(c => c.id === event.contractId);
            if (!contract) return;
            // For now, we store the mapping; parent will apply it
            const existing = updates.get(contract.id) || { ...contract };
            updates.set(contract.id, existing);
        });
        onConfirm(updates, finalStats.frozenData);
    };

    const termActionLabel = leavingStaff.title === 'Học viên' ? 'Tốt nghiệp' : (leavingStaff.title === 'Freelancer' ? 'Dừng hợp tác' : 'Nghỉ việc');
    const termColor = leavingStaff.title === 'Học viên' ? 'text-teal-600 bg-teal-50' : (leavingStaff.title === 'Freelancer' ? 'text-purple-600 bg-purple-50' : 'text-red-600 bg-red-50');

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-[100] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden animate-fade-in-up">
                <div className={`p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center ${step === 2 ? termColor : 'bg-white dark:bg-gray-800'}`}>
                    <div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            {step === 1 ? '⚠️ Cảnh báo Lịch trình tồn đọng' : `Xác nhận ${termActionLabel}`}
                        </h3>
                        <p className="text-sm opacity-80 mt-1">Nhân sự: <strong>{leavingStaff.name}</strong> - {leavingStaff.title}</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-black/10 rounded-full transition-colors"><XMarkIcon className="h-6 w-6" /></button>
                </div>

                <div className="p-6 overflow-y-auto bg-gray-50 dark:bg-gray-900/50 flex-grow">
                    {step === 1 ? (
                        <div className="space-y-4">
                            <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg flex gap-3 items-start">
                                <ExclamationTriangleIcon className="h-6 w-6 text-orange-500 shrink-0" />
                                <div>
                                    <p className="text-sm text-orange-800 font-bold">Phát hiện {futureEvents.length} lịch làm việc sắp tới!</p>
                                    <p className="text-xs text-orange-700 mt-1">
                                        Nhân sự này vẫn đang được phân công trong các hợp đồng chưa hoàn tất.
                                        Vui lòng chọn người thay thế để đảm bảo vận hành trước khi cho nghỉ.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {futureEvents.map(event => (
                                    <div key={event.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <p className="font-bold text-sm text-blue-600">{event.title}</p>
                                                <p className="text-xs text-gray-500 mt-0.5">{new Date(event.date).toLocaleDateString('vi-VN')} {event.startTime ? `(${event.startTime} - ${event.endTime})` : ''}</p>
                                                <p className="text-xs text-gray-400 mt-0.5">HĐ: {event.contractId}</p>
                                            </div>
                                            <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-600 dark:text-gray-300 font-medium">{event.type}</span>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Thay thế bằng:</span>
                                            <div className="flex-grow">
                                                <SmartSearchSelect
                                                    options={getAvailableStaffForEvent(event)}
                                                    value={String(reassignments[event.id] || '')}
                                                    onChange={(val) => setReassignments(prev => ({ ...prev, [event.id]: Number(val) }))}
                                                    placeholder="-- Chọn nhân sự (Đã lọc trùng lịch) --"
                                                    className="w-full text-sm p-2 border rounded-md"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {/* Stats Summary */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
                                    <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-2"><BriefcaseIcon className="h-5 w-5" /></div>
                                    <p className="text-xs text-gray-500 uppercase font-bold">Thâm niên</p>
                                    <p className="text-lg font-black text-gray-800 dark:text-white">{finalStats.daysWorked} ngày</p>
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
                                    <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mx-auto mb-2"><CheckCircleIcon className="h-5 w-5" /></div>
                                    <p className="text-xs text-gray-500 uppercase font-bold">Jobs Hoàn thành</p>
                                    <p className="text-lg font-black text-gray-800 dark:text-white">{finalStats.jobsCompleted}</p>
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
                                    <div className="w-10 h-10 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-2"><StarIcon className="h-5 w-5" /></div>
                                    <p className="text-xs text-gray-500 uppercase font-bold">Đánh giá 5 sao</p>
                                    <p className="text-lg font-black text-gray-800 dark:text-white">{finalStats.total5Stars}</p>
                                </div>
                                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-center">
                                    <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-2"><TrophyIcon className="h-5 w-5" /></div>
                                    <p className="text-xs text-gray-500 uppercase font-bold">Tỷ lệ hài lòng</p>
                                    <p className="text-lg font-black text-gray-800 dark:text-white">{finalStats.ratingRatio}%</p>
                                </div>
                            </div>

                            {/* Final Salary Calculation */}
                            <div className="bg-white dark:bg-gray-800 rounded-xl border border-app shadow-sm overflow-hidden">
                                <div className="p-4 bg-green-50 dark:bg-green-900/20 border-b border-green-100 dark:border-green-800 flex justify-between items-center">
                                    <h4 className="font-bold text-green-800 dark:text-green-300 flex items-center gap-2">
                                        <BanknotesIcon className="h-5 w-5" /> Bảng lương tất toán (Tháng {finalStats.monthLabel})
                                    </h4>
                                    <span className="text-xs bg-white px-2 py-1 rounded border border-green-200 text-green-700 font-medium">Cần thanh toán ngay</span>
                                </div>
                                <div className="p-4 text-sm space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Lương cứng & Phụ cấp (Theo ngày công):</span>
                                        <span className="font-mono font-bold">{(finalStats.payroll.baseSalary + finalStats.payroll.allowance).toLocaleString()} đ</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Lương sản phẩm (Chưa thanh toán):</span>
                                        <span className="font-mono font-bold text-blue-600">+{finalStats.payroll.productSalaryTotal.toLocaleString()} đ</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Thưởng / Phạt khác:</span>
                                        <span className="font-mono font-bold text-orange-600">{(finalStats.payroll.adjustmentsTotal - finalStats.payroll.deductions).toLocaleString()} đ</span>
                                    </div>
                                    <div className="border-t border-dashed border-gray-300 pt-2 mt-2 flex justify-between items-center text-base">
                                        <span className="font-bold text-gray-800 dark:text-white">Thực nhận cuối cùng:</span>
                                        <span className="font-black text-2xl text-green-600">{finalStats.payroll.totalSalary.toLocaleString()} đ</span>
                                    </div>
                                </div>
                            </div>

                            <div className="text-xs text-gray-500 italic text-center">
                                * Sau khi xác nhận, tài khoản sẽ bị vô hiệu hóa và chuyển vào danh sách lưu trữ với thành tích được chốt lại.
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-5 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 bg-white dark:bg-gray-800">
                    {step === 1 ? (
                        <>
                            <button onClick={onClose} className="px-5 py-2.5 rounded-lg text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors">Hủy</button>
                            <button
                                onClick={() => setStep(2)}
                                disabled={Object.keys(reassignments).length < futureEvents.length}
                                className={`px-6 py-2.5 rounded-lg text-sm font-bold text-white shadow-md transition-all ${Object.keys(reassignments).length < futureEvents.length ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                            >
                                Tiếp tục (Đã chọn đủ người thay)
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={() => futureEvents.length > 0 ? setStep(1) : onClose()} className="px-5 py-2.5 rounded-lg text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors">Quay lại</button>
                            <button onClick={handleConfirm} className={`px-6 py-2.5 rounded-lg text-sm font-bold text-white shadow-md transition-all hover:scale-105 ${leavingStaff.title === 'Học viên' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-red-600 hover:bg-red-700'}`}>
                                Xác nhận {termActionLabel} & Lưu hồ sơ
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- DELETE STAFF MODAL ---
const DeleteStaffModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    targetStaff: Staff;
    staffList: Staff[];
    contracts: Contract[];
    onConfirmDelete: (reassignments: Record<string, number>) => void;
}> = ({ isOpen, onClose, targetStaff, staffList, contracts, onConfirmDelete }) => {
    const { allEvents } = useScheduleData();
    const { actualRecords } = useSalaryData();
    const { monthlyAdjustments, leaveRequests, otRequests, lateEarlyRequests } = useContracts();

    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [reassignments, setReassignments] = useState<Record<string, number | undefined>>({});
    const [confirmText, setConfirmText] = useState('');

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) { setStep(1); setReassignments({}); setConfirmText(''); }
    }, [isOpen]);

    // Find all events (past + future) assigned to this staff
    const assignedEvents = useMemo(() => {
        return allEvents.filter(e =>
            e.staff.some(s => s.id === targetStaff.id) && e.contractId
        ).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [allEvents, targetStaff.id]);

    // Find unique contracts that reference this staff
    const affectedContracts = useMemo(() => {
        const contractIds = new Set(assignedEvents.map(e => e.contractId).filter(Boolean));
        return contracts.filter(c => contractIds.has(c.id));
    }, [assignedEvents, contracts]);

    // Related data counts
    const relatedData = useMemo(() => {
        const salaryRecords = actualRecords.filter(r => r.staffId === targetStaff.id).length;
        const adjustments = monthlyAdjustments.filter((a: any) => a.staffId === targetStaff.id).length;
        const leaves = leaveRequests.filter(r => r.staffId === targetStaff.id).length;
        const ots = otRequests.filter(r => r.staffId === targetStaff.id).length;
        const lateEarlies = lateEarlyRequests.filter(r => r.staffId === targetStaff.id).length;
        return { salaryRecords, adjustments, leaves, ots, lateEarlies };
    }, [targetStaff.id, actualRecords, monthlyAdjustments, leaveRequests, otRequests, lateEarlyRequests]);

    // Available staff for replacement (same team or director, no schedule conflict)
    const getAvailableStaffForEvent = useCallback((event: FormattedEvent) => {
        const eventStart = new Date(event.date + (event.startTime ? `T${event.startTime}` : 'T00:00:00'));
        const eventEnd = event.endTime
            ? new Date(event.date + `T${event.endTime}`)
            : new Date(eventStart.getTime() + 60 * 60 * 1000);

        return staffList.filter(s => {
            if (s.id === targetStaff.id) return false;
            if (s.account?.isActive === false) return false;
            if (s.name.includes('(Đã nghỉ)')) return false;
            if (s.id === 999 || s.id === 998) return false;
            return true;
        }).map(s => {
            // Check conflict
            const hasConflict = allEvents.some(otherE => {
                if (!otherE.staff.some(st => st.id === s.id)) return false;
                const otherStart = new Date(otherE.date + (otherE.startTime ? `T${otherE.startTime}` : 'T00:00:00'));
                const otherEnd = otherE.endTime
                    ? new Date(otherE.date + `T${otherE.endTime}`)
                    : new Date(otherStart.getTime() + 60 * 60 * 1000);
                return isTimeOverlap(eventStart, eventEnd, otherStart, otherEnd);
            });
            const sameTeam = s.team === targetStaff.team || s.title === 'Giám Đốc' || s.title === 'Phó giám đốc';
            return {
                value: String(s.id),
                label: `${s.name} (${s.title})${hasConflict ? ' ⚠️ Trùng lịch' : ''}${!sameTeam ? ' 📋 Khác team' : ''}`,
            };
        });
    }, [staffList, targetStaff, allEvents]);

    const hasContracts = affectedContracts.length > 0;
    const allReassigned = assignedEvents.every(e => reassignments[e.id]);

    const handleNext = () => {
        if (step === 1 && hasContracts) { setStep(2); return; }
        if (step === 1 && !hasContracts) { setStep(3); return; }
        if (step === 2) { setStep(3); return; }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-[100] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden animate-fade-in-up">
                {/* Header */}
                <div className="p-5 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                            🗑️ Xóa nhân viên
                        </h3>
                        <p className="text-sm text-red-600/80 mt-0.5">Nhân sự: <strong>{targetStaff.name}</strong> — {targetStaff.title} ({targetStaff.team})</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-red-100 rounded-full"><XMarkIcon className="h-5 w-5 text-red-500" /></button>
                </div>

                {/* Steps indicator */}
                <div className="flex items-center gap-2 px-5 py-3 bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                    {[1, 2, 3].map(s => (
                        <div key={s} className={`flex items-center gap-1.5 text-xs font-bold ${step === s ? 'text-red-600' : step > s ? 'text-green-600' : 'text-gray-400'}`}>
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] ${step === s ? 'bg-red-500' : step > s ? 'bg-green-500' : 'bg-gray-300'}`}>{step > s ? '✓' : s}</span>
                            {s === 1 && 'Dữ liệu'}
                            {s === 2 && 'Bàn giao'}
                            {s === 3 && 'Xác nhận'}
                            {s < 3 && <span className="text-gray-300 mx-1">→</span>}
                        </div>
                    ))}
                </div>

                {/* Body */}
                <div className="p-5 overflow-y-auto flex-grow">
                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-sm text-red-800 font-bold mb-2">⚠️ Hành động này không thể hoàn tác!</p>
                                <p className="text-xs text-red-700">Tất cả dữ liệu liên quan đến nhân viên <strong>{targetStaff.name}</strong> sẽ bị xóa vĩnh viễn.</p>
                            </div>

                            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-100">
                                <h4 className="p-3 text-xs font-bold text-gray-500 uppercase bg-gray-50">Dữ liệu sẽ bị xóa</h4>
                                {[
                                    { label: 'Bản ghi lương sản phẩm', count: relatedData.salaryRecords, color: 'text-blue-600' },
                                    { label: 'Điều chỉnh / Giảm trừ', count: relatedData.adjustments, color: 'text-orange-600' },
                                    { label: 'Đơn xin nghỉ phép', count: relatedData.leaves, color: 'text-purple-600' },
                                    { label: 'Đơn OT', count: relatedData.ots, color: 'text-teal-600' },
                                    { label: 'Đơn đi muộn/về sớm', count: relatedData.lateEarlies, color: 'text-yellow-600' },
                                ].map(item => (
                                    <div key={item.label} className="flex justify-between items-center px-4 py-2.5 text-sm">
                                        <span className="text-gray-700 dark:text-gray-300">{item.label}</span>
                                        <span className={`font-mono font-bold ${item.count > 0 ? item.color : 'text-gray-400'}`}>
                                            {item.count > 0 ? item.count : '—'}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {hasContracts && (
                                <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                                    <p className="text-sm text-orange-800 font-bold flex items-center gap-1">
                                        <ExclamationTriangleIcon className="h-4 w-4" />
                                        Nhân sự này đang được phân công trong {affectedContracts.length} hợp đồng
                                    </p>
                                    <p className="text-xs text-orange-700 mt-1">Ở bước tiếp theo, bạn sẽ chọn nhân sự thay thế cho từng lịch làm việc.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                                <p className="font-bold">Chọn nhân sự thay thế cho {assignedEvents.length} lịch làm việc</p>
                                <p className="text-xs mt-0.5">Nhân sự bị trùng lịch sẽ hiển thị ⚠️. Nhân sự khác team hiển thị 📋.</p>
                            </div>

                            {affectedContracts.map(contract => {
                                const contractEvents = assignedEvents.filter(e => e.contractId === contract.id);
                                return (
                                    <div key={contract.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                                            <p className="font-bold text-sm text-gray-800 dark:text-white">{contract.customerName || contract.id}</p>
                                            <p className="text-xs text-gray-500">HĐ: {contract.id} — {contractEvents.length} lịch</p>
                                        </div>
                                        <div className="divide-y divide-gray-100">
                                            {contractEvents.map(event => (
                                                <div key={event.id} className="p-3 flex flex-col sm:flex-row sm:items-center gap-2">
                                                    <div className="flex-shrink-0 min-w-[180px]">
                                                        <p className="text-xs font-bold text-blue-600">{event.title || event.type}</p>
                                                        <p className="text-[10px] text-gray-500">
                                                            {new Date(event.date).toLocaleDateString('vi-VN')}
                                                            {event.startTime ? ` (${event.startTime}–${event.endTime})` : ''}
                                                        </p>
                                                    </div>
                                                    <div className="flex-grow">
                                                        <SmartSearchSelect
                                                            options={getAvailableStaffForEvent(event)}
                                                            value={String(reassignments[event.id] || '')}
                                                            onChange={(val) => setReassignments(prev => ({ ...prev, [event.id]: Number(val) }))}
                                                            placeholder="-- Chọn nhân sự thay thế --"
                                                            className="w-full text-sm p-2 border rounded-md"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="p-4 bg-red-100 border border-red-300 rounded-lg text-center">
                                <p className="text-lg font-black text-red-700 mb-1">XÁC NHẬN XÓA</p>
                                <p className="text-sm text-red-600">Bạn sắp xóa vĩnh viễn <strong>{targetStaff.name}</strong></p>
                                <p className="text-xs text-red-500 mt-1">Gõ <strong>XOA</strong> vào ô bên dưới để xác nhận</p>
                            </div>
                            <div className="flex justify-center">
                                <input
                                    type="text"
                                    value={confirmText}
                                    onChange={e => setConfirmText(e.target.value.toUpperCase())}
                                    placeholder='Gõ "XOA" để xác nhận'
                                    className="w-48 text-center px-4 py-3 border-2 border-red-300 rounded-lg text-lg font-mono font-bold text-red-700 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none"
                                    autoFocus
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
                    <button
                        onClick={() => step === 1 ? onClose() : setStep(prev => (prev - 1) as 1 | 2 | 3)}
                        className="px-5 py-2 rounded-lg text-sm font-bold text-gray-600 bg-gray-200 hover:bg-gray-300"
                    >
                        {step === 1 ? 'Hủy' : 'Quay lại'}
                    </button>

                    {step < 3 ? (
                        <button
                            onClick={handleNext}
                            disabled={step === 2 && !allReassigned}
                            className={`px-6 py-2 rounded-lg text-sm font-bold text-white shadow-sm transition-all ${(step === 2 && !allReassigned) ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700'
                                }`}
                        >
                            Tiếp tục →
                        </button>
                    ) : (
                        <button
                            onClick={() => onConfirmDelete(reassignments as Record<string, number>)}
                            disabled={confirmText !== 'XOA'}
                            className={`px-6 py-2 rounded-lg text-sm font-bold text-white shadow-sm transition-all ${confirmText !== 'XOA' ? 'bg-gray-400 cursor-not-allowed' : 'bg-red-600 hover:bg-red-700 hover:scale-105'
                                }`}
                        >
                            🗑️ Xóa vĩnh viễn
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

const StaffDetailModal: React.FC<{ staff: Staff, onClose: () => void, onSave: (staff: Staff) => void, onDelete: () => void, onHardDelete?: () => void }> = ({ staff, onClose, onSave, onDelete, onHardDelete }) => {
    // ... (Keep existing implementation) ...
    const [editedStaff, setEditedStaff] = useState<Staff>(staff);
    const { checkPermission, user: authUser } = useAuth();
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const { actualRecords } = useSalaryData();
    const { salaryRules } = usePersonnel();
    const staffRanks = useMemo(() => (salaryRules?.staffRanks || []).sort((a: StaffRankConfig, b: StaffRankConfig) => a.order - b.order), [salaryRules?.staffRanks]);
    const { teams: settingsTeams } = useSettings();
    const availableTeams = useMemo(() => {
        const defaultTeams = ['Sale', 'Lễ Tân', 'Photo', 'Makeup', 'Hậu kỳ', 'Administrator'];
        const enabledTeams = salaryRules?.enabledSalaryTeams || [];
        const settingsTeamNames = (settingsTeams || []).map((t: any) => t.name).filter(Boolean);
        return Array.from(new Set([...defaultTeams, ...enabledTeams, ...settingsTeamNames]));
    }, [salaryRules?.enabledSalaryTeams, settingsTeams]);

    // --- Determine if current edit state is a flexible role ---
    const isFlexibleRole = editedStaff.title === 'Freelancer' || editedStaff.title === 'Học viên';
    const isInactive = editedStaff.account?.isActive === false;

    // ... (Existing handlers) ...
    const [avatarUploading, setAvatarUploading] = useState(false);
    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setAvatarUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'avatars');
                setEditedStaff(prev => ({ ...prev, avatarUrl: url }));
            } catch (error) {
                console.error('Avatar upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setAvatarUploading(false);
            }
        }
    };
    const handleFieldSave = (field: keyof Staff, value: any) => setEditedStaff(prev => ({ ...prev, [field]: value }));
    const handleTitleChange = (newTitle: string) => {
        setEditedStaff(prev => {
            const isNewFlexible = newTitle === 'Freelancer' || newTitle === 'Học viên';
            return {
                ...prev,
                title: newTitle as Title,
                salary: {
                    base: isNewFlexible ? 0 : prev.salary.base,
                    allowance: isNewFlexible ? 0 : prev.salary.allowance
                }
            };
        });
    };
    const handleSalaryChange = (field: 'base' | 'allowance', value: number) => setEditedStaff(prev => ({ ...prev, salary: { ...prev.salary, [field]: value } }));
    const handleBankInfoSave = (field: 'bankName' | 'accountNumber' | 'accountHolder', value: string) => setEditedStaff(prev => ({ ...prev, bankAccount: { ...(prev.bankAccount || { bankName: '', accountNumber: '', accountHolder: '' }), [field]: value } }));

    // --- NEW: Handle Account Save ---
    const handleAccountSave = (field: 'username' | 'password', value: string) => {
        setEditedStaff(prev => ({
            ...prev,
            account: {
                username: prev.account?.username || '',
                password: prev.account?.password || '',
                isActive: prev.account?.isActive ?? true,
                ...prev.account,
                [field]: value
            }
        }));
    };

    const handleSave = () => {
        let staffToSave = { ...editedStaff };
        // Auto-track rank changes
        if (staffToSave.rankId !== staff.rankId) {
            const newRecord: RankHistoryRecord = {
                fromRankId: staff.rankId || undefined,
                toRankId: staffToSave.rankId || undefined,
                changedAt: new Date().toISOString(),
                changedBy: authUser?.name || 'Admin'
            };
            staffToSave.rankHistory = [...(staffToSave.rankHistory || []), newRecord];
        }
        onSave(staffToSave);
    };

    // Label Logic
    const termLabel = editedStaff.title === 'Học viên' ? 'Tốt nghiệp' : (editedStaff.title === 'Freelancer' ? 'Dừng hợp tác' : 'Nghỉ việc');
    const termButtonColor = editedStaff.title === 'Học viên' ? 'text-teal-600 hover:bg-teal-50 border-teal-200' : (editedStaff.title === 'Freelancer' ? 'text-purple-600 hover:bg-purple-50 border-purple-200' : 'text-red-600 hover:bg-red-50 border-red-200');

    const infoClass = "text-sm text-gray-800 dark:text-gray-200";
    const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl m-4 overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className={`flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 ${isInactive ? 'bg-gray-100 dark:bg-gray-900' : ''}`}>
                    <div><h2 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">{isInactive && <span className="px-2 py-0.5 rounded bg-gray-600 text-white text-xs uppercase">Đã nghỉ (Lưu trữ)</span>} Thông Tin Chi Tiết</h2></div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><XMarkIcon className="h-6 w-6" /></button>
                </div>

                {/* Body */}
                <div className="flex-grow overflow-y-auto p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-1 flex flex-col items-center text-center">
                            <div className="relative group">
                                <img src={editedStaff.avatarUrl} alt={editedStaff.name} className={`w-32 h-32 rounded-full object-cover border-4 mb-4 ${isInactive ? 'border-gray-400 grayscale' : 'border-gray-200 dark:border-gray-600'}`} />
                                {!isInactive && <label className="absolute bottom-4 right-0 bg-white dark:bg-gray-700 p-1.5 rounded-full shadow-md cursor-pointer hover:bg-gray-100 transition-colors">
                                    <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                                    <PencilIcon className="h-4 w-4 text-gray-600 dark:text-gray-200" />
                                </label>}
                            </div>
                            <h3 className="text-2xl font-bold mt-2 text-gray-800 dark:text-white">{editedStaff.name}</h3>

                            {/* Role Selector */}
                            <div className="mt-2 w-full max-w-[200px]">
                                <select
                                    value={editedStaff.title}
                                    onChange={(e) => handleTitleChange(e.target.value)}
                                    className="block w-full p-2 text-center text-sm font-bold border rounded-md bg-blue-50 text-blue-700 border-blue-200 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-200 disabled:text-gray-500"
                                    disabled={isInactive}
                                >
                                    {TITLES.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                            <div className="mt-2 w-full max-w-[200px]">
                                <select
                                    value={editedStaff.team}
                                    onChange={(e) => handleFieldSave('team', e.target.value)}
                                    className="block w-full p-1.5 text-center text-xs text-gray-500 border rounded-md disabled:bg-gray-200"
                                    disabled={isInactive}
                                >
                                    {availableTeams.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                                {/* Team phụ */}
                                <div className="mt-1.5">
                                    <span className="text-[10px] font-semibold text-gray-400 block mb-1">Nhóm phụ</span>
                                    <div className="flex flex-wrap gap-1 justify-center">
                                        {availableTeams.filter(t => t !== editedStaff.team).map(t => {
                                            const isSelected = (editedStaff.secondaryTeams || []).includes(t);
                                            return (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    disabled={isInactive}
                                                    onClick={() => {
                                                        const prev = editedStaff.secondaryTeams || [];
                                                        const next = isSelected ? prev.filter(n => n !== t) : [...prev, t];
                                                        handleFieldSave('secondaryTeams', next.length > 0 ? next : undefined);
                                                    }}
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all ${isSelected
                                                        ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-400'
                                                        : 'bg-gray-50 dark:bg-gray-800 text-gray-400 border-gray-200 dark:border-gray-600 hover:border-gray-400'
                                                        } disabled:opacity-50`}
                                                >
                                                    {isSelected ? '✓ ' : ''}{t}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* --- SHOW FROZEN STATS IF ARCHIVED --- */}
                            {isInactive && editedStaff.finalStats && (
                                <div className="mt-4 w-full p-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-left shadow-inner">
                                    <h5 className="font-bold text-xs uppercase text-gray-500 mb-2 border-b pb-1">Thành tích tổng kết</h5>
                                    <div className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
                                        <div className="flex justify-between"><span>Thâm niên:</span> <strong>{editedStaff.finalStats.daysWorked} ngày</strong></div>
                                        <div className="flex justify-between"><span>Job hoàn thành:</span> <strong>{editedStaff.finalStats.jobsCompleted}</strong></div>
                                        <div className="flex justify-between"><span>Đánh giá 5 sao:</span> <strong>{editedStaff.finalStats.total5Stars}</strong></div>
                                        <div className="flex justify-between"><span>Tỷ lệ hài lòng:</span> <strong>{editedStaff.finalStats.ratingRatio}%</strong></div>
                                        <div className="flex justify-between"><span>Cấp bậc cuối:</span> <strong>{editedStaff.finalStats.lastTitle}</strong></div>
                                    </div>
                                </div>
                            )}

                            {isFlexibleRole && !isInactive && (
                                <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-md text-xs text-left text-yellow-800 dark:text-yellow-200">
                                    <p className="font-bold mb-1 flex items-center gap-1"><ExclamationTriangleIcon className="h-3 w-3" /> Chế độ {editedStaff.title}</p>
                                    <ul className="list-disc list-inside space-y-0.5">
                                        <li>Không có lương cứng & phụ cấp ngày.</li>
                                        <li>Ăn theo % doanh thu sản phẩm.</li>
                                        <li>Áp dụng KPI theo số lượng Job.</li>
                                    </ul>
                                </div>
                            )}
                        </div>

                        <div className="md:col-span-2 space-y-6">
                            {isDirector ? (
                                <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <EditableField label="Email" type="email" initialValue={editedStaff.email} onSave={value => handleFieldSave('email', value)} disabled={isInactive} />
                                        <EditableField label="Số điện thoại" type="tel" initialValue={editedStaff.phone} onSave={value => handleFieldSave('phone', value)} disabled={isInactive} />
                                        <EditableField label="Ngày sinh" type="date" initialValue={editedStaff.dob || ''} onSave={value => handleFieldSave('dob', value)} disabled={isInactive} />
                                        <EditableField label="Ngày vào công ty" type="date" initialValue={editedStaff.startDate || ''} onSave={value => handleFieldSave('startDate', value)} disabled={isInactive} />
                                    </div>

                                    {/* Salary Section - Dynamic from Team + Title Config */}
                                    {(() => {
                                        // Find the team config for this employee
                                        const teamConfig = settingsTeams.find((t: any) => t.name === editedStaff.team);
                                        const titleConfig = teamConfig?.titleConfigs?.[editedStaff.title] || null;
                                        const modes = titleConfig?.salaryModes || teamConfig?.salaryModes || [];

                                        const modeLabels: Record<string, string> = {
                                            'fixed': 'Lương cứng', 'product_ranked': 'SP có bậc',
                                            'product_flat': 'SP không bậc', 'commission': 'Hoa hồng',
                                            'allowance': 'Phụ cấp',
                                        };

                                        const hasFixed = modes.includes('fixed');
                                        const hasAllowance = modes.includes('allowance') || modes.includes('fixed');
                                        const hasRanked = modes.includes('product_ranked');
                                        const noSalaryInputs = !hasFixed && !hasAllowance;

                                        return (
                                            <div className={`p-4 rounded-lg border ${noSalaryInputs ? 'bg-gray-50 border-gray-200' : 'bg-green-50 border-green-200'}`}>
                                                <h4 className={`text-sm font-bold mb-3 flex items-center gap-2 ${noSalaryInputs ? 'text-gray-500' : 'text-green-800'}`}>
                                                    <BanknotesIcon className="h-4 w-4" />
                                                    Cơ cấu lương — {editedStaff.team} / {editedStaff.title}
                                                </h4>

                                                {/* Salary Structure Badges */}
                                                <div className="flex flex-wrap gap-1.5 mb-3">
                                                    {modes.map((m: string) => (
                                                        <span key={m} className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 border border-indigo-300">
                                                            {modeLabels[m] || m}
                                                        </span>
                                                    ))}
                                                    {modes.length === 0 && (
                                                        <span className="text-xs text-gray-400 italic">Chưa cấu hình cơ cấu lương cho chức danh này</span>
                                                    )}
                                                </div>

                                                {/* Rank Selector - Only when product_ranked */}
                                                {hasRanked && staffRanks.length > 0 && (
                                                    <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
                                                        <label className="block text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
                                                            Cấp bậc nhân viên
                                                        </label>
                                                        <select
                                                            value={editedStaff.rankId || ''}
                                                            onChange={(e) => handleFieldSave('rankId', e.target.value || undefined)}
                                                            className="block w-full max-w-xs p-2 border rounded-md bg-white dark:bg-gray-800 border-blue-300 dark:border-blue-600 text-blue-900 dark:text-blue-100 font-bold disabled:bg-gray-200 disabled:text-gray-500"
                                                            disabled={isInactive}
                                                        >
                                                            <option value="">-- Chưa phân cấp --</option>
                                                            {staffRanks.map((rank: StaffRankConfig) => (
                                                                <option key={rank.id} value={rank.id}>{rank.name}</option>
                                                            ))}
                                                        </select>
                                                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                                            * Cấp bậc ảnh hưởng đến lương sản phẩm.
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Salary Inputs - Dynamic */}
                                                {(hasFixed || hasAllowance) ? (
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                        {hasFixed && (
                                                            <div>
                                                                <label className={labelClass}>Lương cơ bản (VND)</label>
                                                                <CurrencyInput
                                                                    value={String(editedStaff.salary.base)}
                                                                    onChange={(val) => handleSalaryChange('base', Number(val))}
                                                                    disabled={isInactive}
                                                                    className="w-full p-2 border rounded text-sm font-mono bg-white font-bold text-green-700"
                                                                />
                                                            </div>
                                                        )}
                                                        {hasAllowance && (
                                                            <div>
                                                                <label className={labelClass}>Phụ cấp cố định (VND)</label>
                                                                <CurrencyInput
                                                                    value={String(editedStaff.salary.allowance)}
                                                                    onChange={(val) => handleSalaryChange('allowance', Number(val))}
                                                                    disabled={isInactive}
                                                                    className="w-full p-2 border rounded text-sm font-mono bg-white font-bold text-blue-700"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <p className="text-xs text-gray-400 italic">Chức danh này tính lương theo sản phẩm / hoa hồng, không có lương cứng.</p>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {/* --- NEW: LOGIN INFO SECTION --- */}
                                    <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                        <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                                            <ShieldCheckIcon className="h-4 w-4 text-orange-600" /> Thông tin đăng nhập
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg border border-orange-200 dark:border-orange-800">
                                            <div>
                                                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Tên đăng nhập</label>
                                                <input
                                                    type="text"
                                                    value={editedStaff.account?.username || ''}
                                                    onChange={e => handleAccountSave('username', e.target.value)}
                                                    placeholder="Nhập username"
                                                    disabled={isInactive}
                                                    className="w-full px-3 py-2 border border-orange-300 dark:border-orange-600 rounded-lg text-sm font-semibold bg-white dark:bg-gray-800 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-200 disabled:cursor-not-allowed"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Mật khẩu</label>
                                                <input
                                                    type="text"
                                                    value={editedStaff.account?.password || ''}
                                                    onChange={e => handleAccountSave('password', e.target.value)}
                                                    placeholder="Nhập mật khẩu"
                                                    disabled={isInactive}
                                                    className="w-full px-3 py-2 border border-orange-300 dark:border-orange-600 rounded-lg text-sm font-semibold bg-white dark:bg-gray-800 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-200 disabled:cursor-not-allowed"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- RANK CHANGE HISTORY --- */}
                                    {(editedStaff.rankHistory || []).length > 0 && (
                                        <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                            <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                                                <ClockIcon className="h-4 w-4 text-teal-600" /> Lịch sử thay đổi cấp bậc
                                            </h4>
                                            <div className="bg-teal-50 dark:bg-teal-900/20 p-3 rounded-lg border border-teal-200 dark:border-teal-800 space-y-2 max-h-[200px] overflow-y-auto">
                                                {[...(editedStaff.rankHistory || [])].reverse().map((record, idx) => {
                                                    const fromRank = staffRanks.find((r: StaffRankConfig) => r.id === record.fromRankId);
                                                    const toRank = staffRanks.find((r: StaffRankConfig) => r.id === record.toRankId);
                                                    return (
                                                        <div key={idx} className="flex items-center gap-2 text-xs bg-white dark:bg-gray-800 px-3 py-2 rounded-lg border border-teal-100 dark:border-teal-700">
                                                            <span className="text-gray-400 tabular-nums shrink-0">
                                                                {new Date(record.changedAt).toLocaleDateString('vi-VN')}
                                                            </span>
                                                            <span className="font-bold text-gray-600 dark:text-gray-300">
                                                                {fromRank?.name || 'Chưa phân cấp'}
                                                            </span>
                                                            <span className="text-gray-400">→</span>
                                                            <span className="font-bold text-teal-700 dark:text-teal-300">
                                                                {toRank?.name || 'Chưa phân cấp'}
                                                            </span>
                                                            <span className="ml-auto text-gray-400 italic shrink-0">
                                                                bởi {record.changedBy}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                        <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                                            <UserGroupIcon className="h-4 w-4 text-purple-600" /> Thông tin cá nhân & Liên hệ
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                            <EditableField label="Số CCCD" initialValue={editedStaff.identityCard || ''} onSave={value => handleFieldSave('identityCard', value)} placeholder="Số CCCD/CMND" disabled={isInactive} />
                                            <EditableField label="SĐT Người thân" initialValue={editedStaff.relativePhone || ''} onSave={value => handleFieldSave('relativePhone', value)} placeholder="Liên hệ khẩn cấp" disabled={isInactive} />
                                            <div className="col-span-1 sm:col-span-2">
                                                <EditableField label="Địa chỉ thường trú" initialValue={editedStaff.address || ''} onSave={value => handleFieldSave('address', value)} placeholder="Địa chỉ chi tiết" disabled={isInactive} />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                        <h4 className="text-sm font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2"><CurrencyDollarIcon className="h-4 w-4 text-blue-600" /> Thông tin Tài khoản Nhận lương</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                            <div className="group">
                                                <label className="block text-sm font-medium text-app-secondary mb-1">Ngân hàng</label>
                                                <div className="relative">
                                                    <select
                                                        value={editedStaff.bankAccount?.bankName || ''}
                                                        onChange={(e) => handleBankInfoSave('bankName', e.target.value)}
                                                        className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary disabled:bg-gray-200"
                                                        disabled={isInactive}
                                                    >
                                                        <option value="">-- Chọn ngân hàng --</option>
                                                        {VIETNAM_BANKS.map(bank => (
                                                            <option key={bank.value} value={bank.value}>{bank.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            <EditableField label="Số Tài khoản" initialValue={editedStaff.bankAccount?.accountNumber || ''} onSave={value => handleBankInfoSave('accountNumber', value)} placeholder="Số TK" disabled={isInactive} />
                                            <div className="col-span-1 sm:col-span-2"><EditableField label="Chủ Tài khoản" initialValue={editedStaff.bankAccount?.accountHolder || ''} onSave={value => handleBankInfoSave('accountHolder', value.toUpperCase())} placeholder="NGUYEN VAN A" disabled={isInactive} /></div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div><p className={labelClass}>Email</p><p className={infoClass}>{editedStaff.email}</p></div>
                                    <div><p className={labelClass}>Số điện thoại</p><p className={infoClass}>{editedStaff.phone}</p></div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
                {isDirector && (
                    <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
                        {!isInactive ? (
                            <div className="flex gap-2">
                                <button onClick={onDelete} className={`px-4 py-2 rounded-lg text-sm font-bold border transition-colors ${termButtonColor}`}>
                                    {termLabel}
                                </button>
                                {onHardDelete && (
                                    <button onClick={onHardDelete} className="px-4 py-2 rounded-lg text-sm font-bold border border-red-300 text-red-600 hover:bg-red-50 transition-colors">
                                        🗑️ Xóa
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="text-xs text-gray-500 italic">* Hồ sơ lưu trữ. Không thể chỉnh sửa.</div>
                        )}
                        <div className="flex gap-3">
                            <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Đóng</button>
                            {!isInactive && <button onClick={handleSave} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu thay đổi</button>}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Rank Management Modal ---
const RankManagementModal: React.FC<{ isOpen: boolean; onClose: () => void; ranks: StaffRankConfig[]; onSave: (ranks: StaffRankConfig[]) => void }> = ({ isOpen, onClose, ranks, onSave }) => {
    const [editedRanks, setEditedRanks] = useState<StaffRankConfig[]>([]);

    useEffect(() => {
        if (isOpen) {
            setEditedRanks(ranks && ranks.length > 0 ? [...ranks].sort((a, b) => a.order - b.order) : []);
        }
    }, [isOpen, ranks]);

    const RANK_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

    const addRank = () => {
        const newOrder = editedRanks.length > 0 ? Math.max(...editedRanks.map(r => r.order)) + 1 : 1;
        setEditedRanks(prev => [...prev, {
            id: `rank-${Date.now()}`,
            name: `Cấp bậc ${newOrder}`,
            order: newOrder,
            color: RANK_COLORS[editedRanks.length % RANK_COLORS.length]
        }]);
    };

    const updateRank = (index: number, field: keyof StaffRankConfig, value: any) => {
        setEditedRanks(prev => prev.map((r, i) => i === index ? { ...r, [field]: value } : r));
    };

    const removeRank = (index: number) => {
        setEditedRanks(prev => prev.filter((_, i) => i !== index));
    };

    const moveRank = (index: number, direction: -1 | 1) => {
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= editedRanks.length) return;
        const newRanks = [...editedRanks];
        [newRanks[index], newRanks[newIndex]] = [newRanks[newIndex], newRanks[index]];
        // Re-number orders
        newRanks.forEach((r, i) => r.order = i + 1);
        setEditedRanks(newRanks);
    };

    const handleSave = () => {
        // Re-number orders before saving
        const finalRanks = editedRanks.map((r, i) => ({ ...r, order: i + 1 }));
        onSave(finalRanks);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">Cài đặt Cấp bậc</h3>
                        <p className="text-xs text-gray-500 mt-0.5">Mỗi studio tự định nghĩa tên và thứ tự cấp bậc</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"><XMarkIcon className="h-5 w-5 text-gray-500" /></button>
                </div>

                <div className="p-5 flex-grow overflow-y-auto space-y-3">
                    {editedRanks.length === 0 && (
                        <div className="text-center py-8 text-gray-400">
                            <p className="text-sm">Chưa có cấp bậc nào.</p>
                            <p className="text-xs mt-1">Nhấn "+ Thêm cấp bậc" để bắt đầu.</p>
                        </div>
                    )}
                    {editedRanks.map((rank, index) => (
                        <div key={rank.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 group">
                            <div className="flex flex-col gap-0.5">
                                <button onClick={() => moveRank(index, -1)} disabled={index === 0}
                                    className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs leading-none">▲</button>
                                <button onClick={() => moveRank(index, 1)} disabled={index === editedRanks.length - 1}
                                    className="text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs leading-none">▼</button>
                            </div>
                            <span className="text-xs font-bold text-gray-400 w-6 text-center">{index + 1}</span>
                            <input
                                type="color"
                                value={rank.color || '#3B82F6'}
                                onChange={e => updateRank(index, 'color', e.target.value)}
                                className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                            />
                            <input
                                type="text"
                                value={rank.name}
                                onChange={e => updateRank(index, 'name', e.target.value)}
                                className="flex-grow p-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium bg-white dark:bg-gray-800 text-gray-800 dark:text-white focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Tên cấp bậc (VD: Junior, Senior...)"
                            />
                            <button onClick={() => removeRank(index)}
                                className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <XMarkIcon className="h-4 w-4" />
                            </button>
                        </div>
                    ))}
                    <button onClick={addRank}
                        className="w-full p-3 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-500 hover:text-blue-600 hover:border-blue-400 transition-colors"
                    >
                        + Thêm cấp bậc
                    </button>
                </div>

                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                    <button onClick={onClose} className="px-5 py-2 rounded-lg text-sm font-bold text-gray-600 bg-gray-100 hover:bg-gray-200">Hủy</button>
                    <button onClick={handleSave} className="px-5 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm">Lưu cấp bậc</button>
                </div>
            </div>
        </div>
    );
};

// ... (StaffCard and EmployeeInfo components) ...
const StaffCard: React.FC<{ staff: Staff; onDetailClick: () => void; onImageClick: () => void; rankName?: string; rankColor?: string }> = ({ staff, onDetailClick, onImageClick, rankName, rankColor }) => {
    const currentAllowance = useMemo(() => getAllowanceForDate(staff.allowanceHistory || [], new Date()), [staff.allowanceHistory]);
    const getCardStyle = (title: string) => {
        if (title === 'Freelancer') return 'bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 ring-1 ring-purple-100 dark:ring-purple-900';
        if (title === 'Học viên') return 'bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 ring-1 ring-teal-100 dark:ring-teal-900';
        return 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm';
    };
    const getBadgeStyle = (title: string) => {
        if (title === 'Freelancer') return 'bg-purple-100 text-purple-700 border-purple-200';
        if (title === 'Học viên') return 'bg-teal-100 text-teal-700 border-teal-200';
        return 'bg-[var(--color-accent-50)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]';
    }
    return (
        <div className={`rounded-lg p-4 text-center transform hover:scale-105 hover:shadow-lg transition-all duration-300 flex flex-col ${getCardStyle(staff.title)}`}>
            <img src={staff.avatarUrl} alt={staff.name} className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-white dark:border-gray-700 object-cover cursor-pointer shadow-sm" onClick={(e) => { e.stopPropagation(); onImageClick(); }} />
            <div className="flex-grow cursor-pointer" onClick={onDetailClick}>
                <h3 className="text-lg font-bold text-gray-800 dark:text-white">{staff.name}</h3>
                <div className="flex justify-center items-center gap-2 mt-1 flex-wrap">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${getBadgeStyle(staff.title)}`}>{staff.title}</span>
                    {rankName && <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: `${rankColor || '#3B82F6'}20`, color: rankColor || '#3B82F6', border: `1px solid ${rankColor || '#3B82F6'}40` }}>{rankName}</span>}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-medium">{staff.team}</p>
                {staff.secondaryTeams && staff.secondaryTeams.length > 0 && (
                    <div className="flex flex-wrap gap-1 justify-center mt-1">
                        {staff.secondaryTeams.map(t => (
                            <span key={t} className="text-[9px] px-1.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-700 font-medium">
                                +{t}
                            </span>
                        ))}
                    </div>
                )}
            </div>
            <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-3 space-y-1 text-xs text-left text-gray-600 dark:text-gray-300 cursor-pointer" onClick={onDetailClick}>
                {staff.title !== 'Freelancer' && staff.title !== 'Học viên' ? (<><p className="flex justify-between"><span>Lương CB:</span> <strong>{staff.salary.base.toLocaleString()}</strong></p><p className="flex justify-between"><span>Phụ cấp:</span> <strong>{currentAllowance.toLocaleString()}</strong></p></>) : (<p className="text-center italic opacity-70">Lương theo sản phẩm</p>)}
            </div>
        </div>
    )
};

const EmployeeInfo: React.FC<EmployeeInfoProps> = ({ staffList, onUpdateStaff, onImageClick }) => {
    const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
    const { contracts, updateContract } = useContracts();
    const [isOffboardingModalOpen, setIsOffboardingModalOpen] = useState(false);
    const [staffToOffboard, setStaffToOffboard] = useState<Staff | null>(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [staffToDelete, setStaffToDelete] = useState<Staff | null>(null);
    const [isRankModalOpen, setIsRankModalOpen] = useState(false);
    const { salaryRules, setSalaryRules, deleteEmployee } = usePersonnel();
    const staffRanks = useMemo(() => (salaryRules?.staffRanks || []).sort((a: StaffRankConfig, b: StaffRankConfig) => a.order - b.order), [salaryRules?.staffRanks]);
    const rankMap = useMemo(() => new Map(staffRanks.map((r: StaffRankConfig) => [r.id, r])), [staffRanks]);
    const { teams: allSettingsTeams } = useSettings();
    const availableTeams = useMemo(() => {
        const defaultTeams = ['Sale', 'Lễ Tân', 'Photo', 'Makeup', 'Hậu kỳ', 'Administrator'];
        const enabledTeams = salaryRules?.enabledSalaryTeams || [];
        const fromSettings = (allSettingsTeams || []).map((t: any) => t.name).filter(Boolean);
        return Array.from(new Set([...defaultTeams, ...enabledTeams, ...fromSettings]));
    }, [salaryRules?.enabledSalaryTeams, allSettingsTeams]);

    const handleSaveRanks = (newRanks: StaffRankConfig[]) => {
        setSalaryRules((prev: any) => ({ ...prev, staffRanks: newRanks }));
    };

    const visibleStaffList = useMemo(() => {
        return staffList.filter(s => s.id !== 999 && s.id !== 998);
    }, [staffList]);

    const handleCardClick = (staff: Staff) => { setSelectedStaff(staff); };
    const handleCloseModal = () => { setSelectedStaff(null); };
    const handleSaveChanges = (updatedStaff: Staff) => { onUpdateStaff(updatedStaff); setSelectedStaff(null); };

    // Trigger Offboarding Flow
    const handleDeleteStaff = () => {
        if (selectedStaff) {
            setStaffToOffboard(selectedStaff);
            setIsOffboardingModalOpen(true);
            setSelectedStaff(null);
        }
    };

    // Trigger Hard Delete Flow
    const handleHardDelete = () => {
        if (selectedStaff) {
            setStaffToDelete(selectedStaff);
            setIsDeleteModalOpen(true);
            setSelectedStaff(null);
        }
    };

    const handleConfirmHardDelete = async (reassignments: Record<string, number>) => {
        if (!staffToDelete) return;
        // TODO: Apply reassignments to contracts/events if needed
        // For now, just delete the staff
        try {
            await deleteEmployee(staffToDelete.id);
            setIsDeleteModalOpen(false);
            setStaffToDelete(null);
            alert(`Đã xóa nhân viên ${staffToDelete.name} và toàn bộ dữ liệu liên quan.`);
        } catch (err) {
            alert('Lỗi khi xóa nhân viên. Vui lòng thử lại.');
        }
    };

    const handleConfirmOffboarding = (updates: Map<string, Contract>, finalStats: any) => {
        // 1. Apply contract reassignments
        updates.forEach((contract, contractId) => {
            updateContract(contract);
        });

        // 2. Update Staff Status & Save Stats
        if (staffToOffboard) {
            const deactivatedStaff: Staff = {
                ...staffToOffboard,
                name: `${staffToOffboard.name} (Đã nghỉ)`,
                account: staffToOffboard.account ? { ...staffToOffboard.account, isActive: false } : undefined,
                endDate: new Date().toISOString(),
                finalStats: finalStats // Save frozen stats
            };
            onUpdateStaff(deactivatedStaff);
        }

        setIsOffboardingModalOpen(false);
        setStaffToOffboard(null);
        alert("Đã cập nhật hồ sơ nhân sự, lưu trữ thành tích và trạng thái.");
    };

    return (
        <div className="space-y-6">
            {isOffboardingModalOpen && staffToOffboard && (
                <OffboardingModal
                    isOpen={isOffboardingModalOpen}
                    onClose={() => { setIsOffboardingModalOpen(false); setStaffToOffboard(null); }}
                    leavingStaff={staffToOffboard}
                    staffList={staffList}
                    contracts={contracts}
                    onConfirm={handleConfirmOffboarding}
                />
            )}

            {isDeleteModalOpen && staffToDelete && (
                <DeleteStaffModal
                    isOpen={isDeleteModalOpen}
                    onClose={() => { setIsDeleteModalOpen(false); setStaffToDelete(null); }}
                    targetStaff={staffToDelete}
                    staffList={staffList}
                    contracts={contracts}
                    onConfirmDelete={handleConfirmHardDelete}
                />
            )}

            <div className="flex justify-between items-center">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Thông tin nhân viên</h3>
                <button
                    onClick={() => setIsRankModalOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                    Cài đặt cấp bậc {staffRanks.length > 0 && <span className="bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200 px-1.5 rounded text-[10px] font-bold">{staffRanks.length}</span>}
                </button>
            </div>

            <RankManagementModal
                isOpen={isRankModalOpen}
                onClose={() => setIsRankModalOpen(false)}
                ranks={staffRanks}
                onSave={handleSaveRanks}
            />

            {visibleStaffList.filter(s => !s.name.includes('(Đã nghỉ)')).length > 0 ? (
                <div className="space-y-8">
                    {(() => {
                        // 1. Get all unique teams present in staff list
                        const staffTeams = Array.from(new Set<string>(visibleStaffList.filter(s => !s.name.includes('(Đã nghỉ)')).map(s => s.team))).filter(Boolean);

                        // 2. Merge with default TEAMS, enabledSalaryTeams, and SettingsContext teams
                        const enabledFromRules = salaryRules?.enabledSalaryTeams || [];
                        const fromSettingsCtx = (allSettingsTeams || []).map((t: any) => t.name).filter(Boolean);
                        const allKnownTeams = Array.from(new Set([...TEAMS, ...enabledFromRules, ...fromSettingsCtx, ...staffTeams])).filter(t => t && !['System', 'Khách hàng', 'Administrator'].includes(t));

                        // Final ordered list: use SettingsContext teams order
                        const configOrder = (allSettingsTeams || []).map((t: any) => t.name);
                        const orderedTeams = allKnownTeams.sort((a, b) => {
                            const idxA = configOrder.indexOf(a);
                            const idxB = configOrder.indexOf(b);
                            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                            if (idxA !== -1) return -1;
                            if (idxB !== -1) return 1;
                            return a.localeCompare(b);
                        });

                        return orderedTeams.map(team => {
                            const teamStaff = visibleStaffList.filter(s => !s.name.includes('(Đã nghỉ)') && s.team === team);

                            const isCustom = !TEAMS.includes(team);

                            return (
                                <div key={team} className="animate-fade-in-up">
                                    <h4 className="text-lg font-bold text-gray-700 dark:text-gray-200 mb-3 border-b border-gray-200 dark:border-gray-700 pb-1 flex items-center gap-2">
                                        <span className={`w-2 h-6 rounded-full ${isCustom ? 'bg-gray-400' : 'bg-[var(--color-accent-600)]'}`}></span>
                                        {team}
                                        <span className="text-xs font-normal text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">{teamStaff.length}</span>
                                    </h4>
                                    {teamStaff.length > 0 ? (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                            {teamStaff.map(staff => {
                                                const rank = staff.rankId ? rankMap.get(staff.rankId) : undefined;
                                                return <StaffCard key={staff.id} staff={staff} onDetailClick={() => handleCardClick(staff)} onImageClick={() => onImageClick(staff)} rankName={rank?.name} rankColor={rank?.color} />;
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 text-sm text-gray-400 italic">
                                            <span className="w-2 h-2 rounded-full bg-gray-300 animate-pulse"></span>
                                            Chưa có nhân viên. Bấm vào nhân viên → chọn team "{team}" để thêm.
                                        </div>
                                    )}
                                </div>
                            );
                        });
                    })()}
                </div>
            ) : (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">Chưa có thông tin nhân viên nào.</p>
            )}

            {/* Show Inactive Staff Section */}
            {visibleStaffList.some(s => s.name.includes('(Đã nghỉ)')) && (
                <div className="mt-8 pt-8 border-t border-dashed border-gray-300">
                    <h4 className="text-lg font-semibold text-gray-500 mb-4 flex items-center gap-2">
                        <ArchiveBoxIcon className="h-5 w-5" />
                        Nhân viên đã nghỉ việc
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 opacity-60 grayscale hover:grayscale-0 transition-all">
                        {visibleStaffList.filter(s => s.name.includes('(Đã nghỉ)')).map(staff => {
                            const rank = staff.rankId ? rankMap.get(staff.rankId) : undefined;
                            return <StaffCard key={staff.id} staff={staff} onDetailClick={() => handleCardClick(staff)} onImageClick={() => onImageClick(staff)} rankName={rank?.name} rankColor={rank?.color} />;
                        })}
                    </div>
                </div>
            )}

            {selectedStaff && (
                <StaffDetailModal
                    staff={selectedStaff}
                    onClose={handleCloseModal}
                    onSave={handleSaveChanges}
                    onDelete={handleDeleteStaff}
                    onHardDelete={handleHardDelete}
                />
            )}
        </div>
    );
};

export default EmployeeInfo;
