
import React, { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { Staff, Team, Contract } from '../../types';
import Overview from './Overview';
import { TrophyIcon, StarIcon, SparklesIcon, FireIcon, CalendarDaysIcon, ClockIcon, CurrencyDollarIcon, CheckBadgeIcon, XMarkIcon, GiftIcon, ExclamationTriangleIcon, MapPinIcon, HeartIcon } from '../contracts/components/shared/Icons';
import { TEAM_SLOGANS } from '../../data/slogans';
import { getRuleForDate, initialSalaryRuleHistory } from '../../data/salaryRules';
import { calculateMonthlyStaffSalary } from '../../utils/financialUtils';
import { useSalaryData } from '../personnel/useSalaryData';
import { useScheduleData, FormattedEvent } from '../schedule/useScheduleData';
import ContractDetailModal from '../contracts/components/ContractDetailModal'; // Import Contract Modal

interface LeaderboardItem {
    id: number;
    name: string;
    avatarUrl: string;
    team: string;
    rank?: number;
    sale: { contracts: number; revenue: number };
    photo: {
        totalContracts: number;
        totalConcepts: number;
        totalEvents: number;
    };
    makeup: { layouts: number; km: number };
    reception: { contracts: number; costumes: number };
}

// --- ANIMATIONS ---
const styles = `
  @keyframes shake {
    0% { transform: rotate(0deg); }
    25% { transform: rotate(5deg); }
    50% { transform: rotate(0eg); }
    75% { transform: rotate(-5deg); }
    100% { transform: rotate(0deg); }
  }
  .animate-shake-box {
    animation: shake 0.5s infinite;
  }
  @keyframes pop-open {
    0% { transform: scale(0.5); opacity: 0; }
    80% { transform: scale(1.1); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  .animate-pop {
    animation: pop-open 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }
`;

// --- COMPONENT: OVERDUE TASKS MODAL ---
const OverdueTasksModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    tasks: FormattedEvent[];
    onViewContract: (id: string, focusField?: string) => void;
}> = ({ isOpen, onClose, tasks, onViewContract }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-[200] flex justify-center items-center p-4 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-pop border border-red-200" onClick={e => e.stopPropagation()}>
                <div className="bg-red-50 dark:bg-red-900/30 p-4 border-b border-red-100 dark:border-red-800 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                        <ExclamationTriangleIcon className="h-6 w-6" />
                        Công việc Quá hạn ({tasks.length})
                    </h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-400 hover:text-gray-600" /></button>
                </div>

                <div className="p-4 max-h-[60vh] overflow-y-auto space-y-3">
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                        Các công việc dưới đây đã qua thời hạn nhưng chưa được xác nhận hoàn thành trên hệ thống. Vui lòng kiểm tra và xử lý ngay.
                    </p>
                    {tasks.map((task, idx) => {
                        // Extract Zalo Suffix logic locally
                        let suffix = task.zaloGroupName || '';
                        if (task.contractId && suffix.includes(task.contractId)) {
                            suffix = suffix.replace(task.contractId, '').trim();
                        }
                        // Fallback if empty suffix
                        if (!suffix) suffix = task.customerName;

                        return (
                            <div
                                key={idx}
                                className="p-3 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-sm hover:border-red-300 transition-colors cursor-pointer group"
                                onClick={() => { onViewContract(task.contractId, task.focusField); onClose(); }}
                            >
                                <div className="flex justify-between items-start gap-2">
                                    <div className="font-bold text-sm text-gray-800 dark:text-white leading-tight group-hover:text-blue-600 transition-colors">
                                        {task.title}
                                    </div>
                                    <span className="text-xs font-bold text-red-600 bg-red-50 dark:bg-red-900/50 px-2 py-0.5 rounded whitespace-nowrap border border-red-100">
                                        {new Date(task.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                                    </span>
                                </div>

                                <div className="mt-2 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm">
                                        {task.contractId && (
                                            <span className="font-mono font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                                                {task.contractId}
                                            </span>
                                        )}
                                        <span className="font-medium text-gray-600 dark:text-gray-300 truncate max-w-[200px]" title={suffix}>
                                            {suffix}
                                        </span>
                                    </div>

                                    <div className="text-[10px] text-blue-500 font-bold opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                        Xác nhận ngay &rarr;
                                    </div>
                                </div>

                                {task.missingRoles && task.missingRoles.length > 0 && (
                                    <div className="mt-2 text-[10px] text-orange-600 font-bold bg-orange-50 px-2 py-1 rounded border border-orange-100 w-fit flex items-center gap-1">
                                        <ExclamationTriangleIcon className="h-3 w-3" />
                                        Thiếu xác nhận: {task.missingRoles.join(', ')}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg text-sm font-bold text-gray-700 dark:text-gray-200">Đóng</button>
                </div>
            </div>
        </div>
    );
};

const FeedbackGiftModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    feedbacks: { customer: string; comment: string; date: string; contractId: string; bonus: number }[];
    totalBonus: number;
}> = ({ isOpen, onClose, feedbacks, totalBonus }) => {
    const [isOpened, setIsOpened] = useState(false);

    useEffect(() => {
        if (isOpen) setIsOpened(false);
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-[200] flex justify-center items-center p-4 backdrop-blur-sm" onClick={onClose}>
            <style>{styles}</style>

            <div className="relative w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                {!isOpened ? (
                    <div className="flex flex-col items-center justify-center cursor-pointer transform transition-transform hover:scale-105" onClick={() => setIsOpened(true)}>
                        <div className="text-[150px] animate-shake-box drop-shadow-2xl filter brightness-110">
                            🎁
                        </div>
                        <div className="mt-8 text-white text-2xl font-bold animate-pulse text-center bg-black/30 px-6 py-2 rounded-full border border-white/20 backdrop-blur-md">
                            Chạm để mở quà Feedback!
                        </div>
                        <p className="text-white/70 mt-2 text-sm">Bạn có {feedbacks.length} đánh giá 5 sao chưa xem chi tiết</p>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden animate-pop border-4 border-yellow-400">
                        {/* Header */}
                        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-6 text-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-full opacity-20 bg-[url('https://www.transparenttextures.com/patterns/confetti.png')]"></div>
                            <button onClick={onClose} className="absolute top-4 right-4 text-white/80 hover:text-white p-1 bg-black/10 rounded-full">
                                <XMarkIcon className="h-6 w-6" />
                            </button>

                            <h3 className="text-3xl font-black text-white drop-shadow-md uppercase tracking-wide">
                                Tuyệt Vời!
                            </h3>
                            <p className="text-white/90 font-medium mt-1">Khách hàng rất yêu quý bạn</p>

                            <div className="mt-4 inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-2 rounded-lg border border-white/30 shadow-inner">
                                <span className="text-yellow-100 text-xs font-bold uppercase">Tổng thưởng nhận được:</span>
                                <span className="text-2xl font-black text-white">{totalBonus.toLocaleString()} đ</span>
                            </div>
                        </div>

                        {/* List */}
                        <div className="p-6 bg-gray-50 dark:bg-gray-900/50 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-4">
                            {feedbacks.map((fb, idx) => (
                                <div key={idx} className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm relative group hover:shadow-md transition-all">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-green-500 rounded-l-xl"></div>
                                    <div className="pl-3">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex items-center gap-2">
                                                <div className="flex text-yellow-400">
                                                    {[1, 2, 3, 4, 5].map(s => <StarIcon key={s} className="h-4 w-4" />)}
                                                </div>
                                                <span className="text-xs font-bold text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">{fb.contractId}</span>
                                            </div>
                                            <span className="text-sm font-bold text-green-600">+{fb.bonus.toLocaleString()} đ</span>
                                        </div>
                                        <p className="text-gray-700 dark:text-gray-300 italic text-sm mb-2">"{fb.comment}"</p>
                                        <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-700 pt-2 mt-2">
                                            <p className="text-xs font-bold text-blue-600">{fb.customer}</p>
                                            <p className="text-[10px] text-gray-400">{new Date(fb.date).toLocaleDateString('vi-VN')}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-center">
                            <button onClick={onClose} className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all text-sm">
                                Tiếp tục phát huy nhé! 💪
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const AttendanceTracker: React.FC<{
    currentLeave: number;
    maxLeave: number;
    daysWorked: number; // Days worked so far
    totalDaysInMonth: number; // Total possible working days in current month
    unauthorizedLeave: boolean; // Flag if there is any violation
}> = ({ currentLeave, maxLeave, daysWorked, totalDaysInMonth, unauthorizedLeave }) => {

    // Status Logic
    let statusText = "Xuất sắc! Giữ vững nhé";
    let colorClass = "from-green-400 to-emerald-500";
    let trackColor = "bg-green-200";
    let statusLabel = "An toàn";

    // Check Conditions
    if (unauthorizedLeave || currentLeave > maxLeave) {
        statusText = unauthorizedLeave ? "Có vi phạm (Không phép)!" : `Đã nghỉ quá ${currentLeave - maxLeave} ngày!`;
        colorClass = "from-red-500 to-rose-600";
        trackColor = "bg-red-200";
        statusLabel = "Không đạt";
    } else if (daysWorked < totalDaysInMonth) {
        // Still working through the month
        statusText = "Đang tích lũy ngày công";
        colorClass = "from-yellow-400 to-orange-500";
        trackColor = "bg-yellow-200";
        statusLabel = "Chưa hoàn thành";
    }

    // Progress percentage based on days worked vs total days
    const percent = totalDaysInMonth > 0 ? (daysWorked / totalDaysInMonth) * 100 : 0;

    return (
        <div className="bg-black/20 backdrop-blur-md rounded-xl p-3 border border-white/10 flex flex-col justify-between h-full min-h-[90px]">
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                    <ClockIcon className="h-4 w-4 text-white/90" />
                    <div>
                        <span className="text-xs font-bold text-white uppercase tracking-wider block">Chuyên Cần</span>
                        <span className={`text-[10px] font-bold ${statusLabel === 'Không đạt' ? 'text-red-300' : (statusLabel === 'Chưa hoàn thành' ? 'text-yellow-300' : 'text-green-300')}`}>
                            {statusLabel}
                        </span>
                    </div>
                </div>
                <div className="text-right">
                    <span className="text-white text-sm font-bold">{daysWorked}</span>
                    <span className="text-[10px] text-white/60">/{totalDaysInMonth} ngày</span>
                </div>
            </div>

            <div>
                <div className={`w-full h-2 rounded-full ${trackColor} bg-opacity-30 overflow-hidden mb-1`}>
                    <div
                        className={`h-full rounded-full bg-gradient-to-r ${colorClass} transition-all duration-1000 shadow-[0_0_10px_currentColor]`}
                        style={{ width: `${percent}%` }}
                    ></div>
                </div>
                <div className="flex justify-between items-end">
                    <p className="text-[9px] text-white/70 italic">Nghỉ: {currentLeave}/{maxLeave} (phép)</p>
                    <p className="text-[9px] font-medium text-white/90 italic text-right">{statusText}</p>
                </div>
            </div>
        </div>
    );
};

// Re-exporting StaffDashboard as default
const MotivationBanner: React.FC<{
    user: Staff;
    stats: LeaderboardItem | null;
    salaryRules: any;
    feedbackData: { count: number; totalBonus: number; items: any[] };
    attendanceData: { currentLeave: number; maxLeave: number; daysWorked: number; totalDaysInMonth: number; unauthorizedLeave: boolean };
    overdueCount: number;
    onOpenOverdue: () => void;
}> = ({ user, stats, salaryRules, feedbackData, attendanceData, overdueCount, onOpenOverdue }) => {
    // Slogan Logic
    const slogans = TEAM_SLOGANS[user.title === 'Giám Đốc' || user.title === 'Phó giám đốc' ? user.title : user.team] || TEAM_SLOGANS['Sale'];
    const dayOfMonth = new Date().getDate();
    const sloganIndex = dayOfMonth % slogans.length;
    const todaySlogan = slogans[sloganIndex];

    const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
    const isFreelancer = user.title === 'Freelancer';

    // --- DETERMINE IF KPI SHOULD BE SHOWN ---
    // Show KPI if: Team is Sale OR Title is Freelancer
    const showKPI = user.team === 'Sale' || isFreelancer;

    // --- DETERMINE METRICS & KPI FROM SETTINGS ---
    let current = 0;
    let tiers: { threshold: number; amount: number }[] = [];
    let label = '';
    let unit = '';

    // Logic Mapping based on Salary Structure Settings
    if (user.team === 'Sale') {
        current = stats?.sale.contracts || 0;
        tiers = salaryRules?.bonuses?.kpi?.sale || [];
        label = 'Hợp đồng đã chốt';
        unit = 'HĐ';
    } else if (showKPI) {
        // Freelancers
        current = user.team === 'Photo' ? (stats?.photo.totalContracts || 0) : (user.team === 'Makeup' ? (stats?.makeup.layouts || 0) : (stats?.reception.contracts || 0));
        tiers = salaryRules?.freelancer?.kpi || [];
        label = user.team === 'Photo' ? 'Show chụp' : (user.team === 'Makeup' ? 'Layout' : 'Hợp đồng phục vụ');
        unit = user.team === 'Makeup' ? 'Lượt' : 'Show';
    }

    tiers.sort((a, b) => a.threshold - b.threshold);

    const maxTarget = tiers.length > 0 ? tiers[tiers.length - 1].threshold * 1.2 : (current > 0 ? current * 1.5 : 10);
    const percent = Math.min(100, Math.round((current / maxTarget) * 100));

    const currentTier = [...tiers].reverse().find(t => current >= t.threshold);
    const nextTier = tiers.find(t => current < t.threshold);

    const getGradient = () => {
        switch (user.team) {
            case 'Sale': return 'from-teal-600 to-emerald-800';
            case 'Photo': return 'from-blue-600 to-indigo-800';
            case 'Makeup': return 'from-rose-500 to-pink-800';
            case 'Lễ Tân': return 'from-orange-500 to-amber-700';
            default: return 'from-purple-600 to-blue-800';
        }
    };

    return (
        <>
            {/* OVERDUE NOTIFICATION BANNER */}
            {overdueCount > 0 && (
                <div
                    onClick={onOpenOverdue}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-3 rounded-xl mb-6 flex items-center justify-between shadow-lg cursor-pointer animate-pulse transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <ExclamationTriangleIcon className="h-6 w-6 text-white" />
                        <span className="font-bold text-sm md:text-base">
                            CẢNH BÁO: Bạn có <span className="text-yellow-300 text-lg mx-1 border-b-2 border-yellow-300">{overdueCount}</span> công việc quá hạn chưa xử lý!
                        </span>
                    </div>
                    <span className="text-xs bg-white/20 px-3 py-1 rounded-full font-bold whitespace-nowrap border border-white/40">Xem & Xử lý ngay &rarr;</span>
                </div>
            )}

            <div className={`relative overflow-hidden rounded-2xl shadow-xl bg-gradient-to-br ${getGradient()} text-white p-6 mb-8`}>
                {isGiftModalOpen && (
                    <FeedbackGiftModal
                        isOpen={isGiftModalOpen}
                        onClose={() => setIsGiftModalOpen(false)}
                        feedbacks={feedbackData.items}
                        totalBonus={feedbackData.totalBonus}
                    />
                )}

                {/* Decoration Circles */}
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-10 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -ml-10 -mb-10 w-40 h-40 rounded-full bg-white opacity-10 blur-2xl"></div>

                <div className="relative z-10 flex flex-col xl:flex-row gap-6">

                    {/* Left: Greeting & Personal Stats */}
                    <div className="flex-1 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 border border-white/30 shadow-sm">
                                    <SparklesIcon className="h-3 w-3 text-yellow-300" /> {user.title} Team {user.team}
                                </span>
                                <span className="text-white/70 text-xs font-medium bg-black/20 px-2 py-1 rounded-full">{new Date().toLocaleDateString('vi-VN')}</span>
                            </div>
                            <h2 className="text-3xl font-bold mb-2 leading-tight">
                                Chào {user.name}!
                            </h2>
                            <div className="relative inline-block mt-1">
                                <div className="absolute inset-0 bg-black/40 blur-md rounded-lg transform scale-105"></div>
                                <p className="relative text-white font-serif text-sm md:text-base italic px-4 py-2 border-l-4 border-yellow-400 bg-white/10 rounded-r-lg backdrop-blur-sm max-w-xl leading-relaxed shadow-lg">
                                    "{todaySlogan}"
                                </p>
                            </div>
                        </div>

                        {/* Personal Performance Widgets */}
                        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* 1. Attendance Tracker - ONLY FOR OFFICIAL STAFF */}
                            {!isFreelancer && (
                                <AttendanceTracker
                                    currentLeave={attendanceData.currentLeave}
                                    maxLeave={attendanceData.maxLeave}
                                    daysWorked={attendanceData.daysWorked}
                                    totalDaysInMonth={attendanceData.totalDaysInMonth}
                                    unauthorizedLeave={attendanceData.unauthorizedLeave}
                                />
                            )}

                            {/* 2. 5-Star Rewards (Clickable) - HIDDEN FOR FREELANCERS */}
                            {!isFreelancer && (
                                <div
                                    className="bg-gradient-to-br from-yellow-500/20 to-orange-600/20 backdrop-blur-md rounded-xl p-3 border border-yellow-400/30 flex flex-col justify-between cursor-pointer hover:bg-white/10 transition-all hover:scale-[1.02] group relative overflow-hidden"
                                    onClick={() => feedbackData.count > 0 && setIsGiftModalOpen(true)}
                                >
                                    <div className="absolute -right-4 -top-4 w-16 h-16 bg-yellow-400/20 rounded-full blur-xl group-hover:bg-yellow-400/40 transition-all"></div>

                                    <div className="flex justify-between items-start relative z-10">
                                        <div className="flex items-center gap-2">
                                            <StarIcon className="h-4 w-4 text-yellow-300 drop-shadow-md" />
                                            <span className="text-xs font-bold text-white uppercase tracking-wider">Thưởng 5 Sao</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-lg font-black text-yellow-300 drop-shadow-sm">+{feedbackData.totalBonus.toLocaleString()}</span>
                                            <span className="text-[10px] text-white/60 block">VNĐ</span>
                                        </div>
                                    </div>

                                    <div className="mt-2 flex items-center justify-between relative z-10">
                                        <div className="flex items-center gap-1 bg-black/20 px-2 py-1 rounded text-xs">
                                            <span className="font-bold text-white">{feedbackData.count}</span>
                                            <span className="text-white/70">lượt đánh giá</span>
                                        </div>
                                        {feedbackData.count > 0 && (
                                            <span className="text-[10px] font-bold text-yellow-200 group-hover:underline flex items-center gap-1 animate-pulse">
                                                <GiftIcon className="h-3 w-3" /> Mở quà ngay
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: KPI Progress (Large) - ONLY SHOW FOR SALE or FREELANCER */}
                    {showKPI ? (
                        <div className="w-full xl:w-[450px] bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 shadow-inner flex flex-col justify-center">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <span className="text-xs font-bold uppercase text-white/90 flex items-center gap-2 tracking-wider">
                                        <FireIcon className="h-5 w-5 text-orange-400 drop-shadow-md" /> TIẾN ĐỘ THƯỞNG KPI
                                    </span>
                                    <p className="text-[11px] text-white/50 mt-1">{label}</p>
                                </div>
                                {currentTier ? (
                                    <span className="text-xs font-bold bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1 animate-bounce">
                                        <TrophyIcon className="h-4 w-4" />
                                        +{currentTier.amount.toLocaleString()}đ
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-medium text-white/40 bg-black/20 px-2 py-1 rounded">Chưa đạt mốc</span>
                                )}
                            </div>

                            {/* Progress Bar Container */}
                            <div className="relative py-2">
                                {/* The Bar */}
                                <div className="relative w-full h-4 bg-black/30 rounded-full mb-2 overflow-visible border border-white/5">
                                    {/* Fill */}
                                    <div
                                        className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-yellow-300 via-orange-400 to-red-500 shadow-[0_0_20px_rgba(251,146,60,0.6)] transition-all duration-1000 ease-out z-10"
                                        style={{ width: `${percent}%` }}
                                    >
                                        {/* Tooltip for Current Position */}
                                        <div className="absolute -right-4 -top-9 transform transition-all duration-500">
                                            <div className="bg-white text-blue-900 text-xs font-black px-2 py-1 rounded shadow-lg border border-blue-100">
                                                {current}
                                            </div>
                                            <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-white mx-auto"></div>
                                        </div>
                                    </div>

                                    {/* Tiers Markers */}
                                    {tiers.map((t, i) => {
                                        const posPercent = Math.min(100, (t.threshold / maxTarget) * 100);
                                        const isPassed = current >= t.threshold;
                                        return (
                                            <div
                                                key={i}
                                                className="absolute top-1/2 -translate-y-1/2 flex flex-col items-center z-20 group"
                                                style={{ left: `${posPercent}%` }}
                                            >
                                                {/* Dot */}
                                                <div className={`w-3 h-3 rounded-full border-2 transition-colors duration-500 ${isPassed ? 'bg-yellow-400 border-white' : 'bg-gray-800 border-gray-500'}`}></div>

                                                {/* Label Below */}
                                                <div className="absolute top-5 flex flex-col items-center w-24 text-center pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity">
                                                    <span className={`text-[10px] font-bold ${isPassed ? 'text-white' : 'text-white/50'}`}>{t.threshold} {unit}</span>
                                                    <span className={`text-[9px] ${isPassed ? 'text-yellow-300' : 'text-white/40'}`}>{(t.amount / 1000)}k</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Next Milestone Text */}
                            <div className="flex justify-between items-end mt-8 pt-4 border-t border-white/10">
                                <div>
                                    <p className="text-[10px] text-white/50 uppercase font-bold tracking-wider">Thành tích hiện tại</p>
                                    <p className="font-black text-2xl mt-0.5">{current} <span className="text-sm font-medium opacity-70">{unit}</span></p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-white/50 uppercase font-bold tracking-wider">Mục tiêu tiếp theo</p>
                                    {nextTier ? (
                                        <p className="font-bold text-yellow-300 text-sm mt-0.5">
                                            Cần thêm <span className="text-lg font-black text-white">{nextTier.threshold - current} {unit}</span>
                                            <span className="block text-[10px] text-white/80">➜ Nhận thưởng {(nextTier.amount).toLocaleString()}đ</span>
                                        </p>
                                    ) : (
                                        <p className="text-sm font-bold text-green-300 flex items-center gap-1 bg-green-500/20 px-2 py-1 rounded">
                                            <CheckBadgeIcon className="h-4 w-4" /> Đã Max Level!
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        // Placeholder for Official Staff (Non-Sale)
                        <div className="hidden xl:flex w-[450px] items-center justify-center bg-white/5 rounded-2xl border border-white/10">
                            <div className="text-center opacity-70">
                                <SparklesIcon className="h-16 w-16 mx-auto mb-2 text-white/50" />
                                <p className="text-lg font-bold">Chúc bạn làm việc hiệu quả!</p>
                                <p className="text-sm">Hãy tập trung vào chất lượng dịch vụ.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

const PersonalSummaryPanel: React.FC<{
    user: Staff;
    upcomingEvents: FormattedEvent[];
    overdueEvents: FormattedEvent[];
    recentFeedback: any[];
    payrollData: any;
    onViewContract: (id: string, focusField?: string) => void;
}> = ({ user, upcomingEvents, overdueEvents, recentFeedback, payrollData, onViewContract }) => {

    // --- HELPER: GROUP EVENTS BY DAY ---
    const getDateColorClass = (dateIndex: number) => {
        const colors = [
            'bg-blue-50 border-blue-200 text-blue-800',
            'bg-purple-50 border-purple-200 text-purple-800',
            'bg-teal-50 border-teal-200 text-teal-800',
            'bg-indigo-50 border-indigo-200 text-indigo-800',
            'bg-pink-50 border-pink-200 text-pink-800',
        ];
        return colors[dateIndex % colors.length];
    };

    const groupedSchedule = useMemo(() => {
        const groups: Record<string, FormattedEvent[]> = {};
        upcomingEvents.forEach(event => {
            const dateKey = new Date(event.date).toDateString();
            if (!groups[dateKey]) groups[dateKey] = [];
            groups[dateKey].push(event);
        });
        return groups;
    }, [upcomingEvents]);

    // Sort dates
    const sortedDateKeys = Object.keys(groupedSchedule).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    return (
        <div className="h-full flex flex-col gap-6">
            {/* 1. WARNINGS LIST (Detailed backup if user ignores banner) */}
            {overdueEvents.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 mb-2 text-red-700 dark:text-red-300">
                        <ExclamationTriangleIcon className="h-5 w-5" />
                        <h4 className="font-bold uppercase text-sm">Danh sách quá hạn ({overdueEvents.length})</h4>
                    </div>
                    <ul className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                        {overdueEvents.map(e => {
                            // Extract Zalo Suffix logic
                            let suffix = e.zaloGroupName;
                            if (e.contractId && suffix.includes(e.contractId)) {
                                suffix = suffix.replace(e.contractId, '').trim();
                            }
                            // Fallback if empty
                            if (!suffix) suffix = e.customerName;

                            return (
                                <li key={e.id} className="text-xs bg-white dark:bg-gray-800 p-2 rounded border border-red-100 dark:border-red-900/50 hover:border-red-300 transition-colors cursor-pointer" onClick={() => onViewContract(e.contractId, e.focusField)}>
                                    <div className="flex justify-between font-bold text-gray-800 dark:text-white">
                                        <span>{e.title}</span>
                                        <span className="text-red-600 font-mono">{new Date(e.date).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                    <div className="mt-1 flex justify-between items-center">
                                        {e.contractId && (
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="font-mono font-bold text-blue-600 bg-blue-50 px-1 rounded border border-blue-100">
                                                    {e.contractId}
                                                </span>
                                                <span className="text-[11px] italic text-gray-500 truncate max-w-[150px]" title={suffix}>
                                                    {suffix}
                                                </span>
                                            </div>
                                        )}
                                        <span className="text-[10px] text-blue-500 hover:underline">Xử lý &rarr;</span>
                                    </div>
                                    {e.missingRoles && e.missingRoles.length > 0 && (
                                        <div className="mt-1 text-[10px] text-red-500 italic">Thiếu: {e.missingRoles.join(', ')}</div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}

            {/* 2. FEEDBACK LIST */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-app overflow-hidden">
                <div className="p-4 border-b border-app bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-gray-800 dark:to-gray-900 flex justify-between items-center">
                    <h4 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <StarIcon className="h-5 w-5 text-yellow-500" />
                        Feedback mới nhất
                    </h4>
                </div>

                <div className="p-0 max-h-[300px] overflow-y-auto custom-scrollbar">
                    {recentFeedback && recentFeedback.length > 0 ? (
                        <div className="divide-y divide-gray-100 dark:divide-gray-700">
                            {recentFeedback.map((fb, idx) => (
                                <div key={idx} className="p-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="text-xs font-bold text-blue-600">{fb.customer}</span>
                                        <div className="flex text-yellow-400">
                                            {[...Array(5)].map((_, i) => (
                                                <StarIcon key={i} className={`h-3 w-3 ${i < 5 ? 'fill-current' : 'text-gray-300'}`} />
                                            ))}
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-700 dark:text-gray-300 italic mb-2">"{fb.comment}"</p>
                                    <div className="flex justify-between items-center text-[10px] text-gray-400">
                                        <span>{new Date(fb.date).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-6 text-center text-gray-400 italic text-sm">
                            Chưa có feedback nào gần đây.
                        </div>
                    )}
                </div>
            </div>

            {/* 3. UPCOMING SCHEDULE (Grouped by Day) */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-app overflow-hidden flex-1 min-h-[400px] flex flex-col">
                <div className="p-4 border-b border-app bg-gray-50 dark:bg-gray-900 flex justify-between items-center shrink-0">
                    <h4 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <CalendarDaysIcon className="h-5 w-5 text-blue-500" />
                        Lịch trình 7 ngày tới
                    </h4>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">{upcomingEvents.length}</span>
                </div>

                <div className="p-4 overflow-y-auto flex-grow space-y-4 custom-scrollbar">
                    {upcomingEvents.length > 0 ? (
                        sortedDateKeys.map((dateKey, dateIdx) => {
                            const events = groupedSchedule[dateKey];
                            const dateObj = new Date(dateKey);
                            const isToday = dateObj.toDateString() === new Date().toDateString();

                            return (
                                <div key={dateKey} className={`rounded-lg border overflow-hidden ${getDateColorClass(dateIdx)}`}>
                                    <div className="px-3 py-2 border-b border-inherit flex justify-between items-center bg-white/50">
                                        <span className="font-bold text-sm uppercase">
                                            {isToday ? 'Hôm nay - ' : ''}{dateObj.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })}
                                        </span>
                                        <span className="text-xs font-medium bg-white px-2 rounded-full shadow-sm">{events.length} việc</span>
                                    </div>
                                    <div className="divide-y divide-inherit/50 bg-white">
                                        {events.map((e, idx) => {
                                            // Extract Zalo Suffix logic locally for display
                                            let suffix = e.zaloGroupName || '';
                                            if (e.contractId && suffix.includes(e.contractId)) {
                                                suffix = suffix.replace(e.contractId, '').trim();
                                            }
                                            if (!suffix) suffix = e.customerName;

                                            return (
                                                <div key={idx} className="p-3 hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => onViewContract(e.contractId, e.focusField)}>
                                                    <div className="flex justify-between items-start gap-2">
                                                        <div className="font-bold text-sm text-gray-800 dark:text-gray-200 leading-tight">
                                                            {e.title}
                                                        </div>
                                                        <div className="flex items-center gap-1 whitespace-nowrap text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                                                            <ClockIcon className="h-3 w-3" />
                                                            {e.startTime || '??:??'}
                                                        </div>
                                                    </div>

                                                    {/* Contract & Zalo Info */}
                                                    <div className="mt-1.5 text-xs text-gray-600 dark:text-gray-400 space-y-0.5">
                                                        {e.contractId && (
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="font-mono font-bold text-blue-600 bg-blue-50 px-1 rounded border border-blue-100 hover:bg-blue-100">
                                                                    {e.contractId}
                                                                </span>
                                                                <span className="text-[11px] italic text-gray-500 truncate max-w-[200px]" title={suffix}>
                                                                    ({suffix})
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-1 mt-1 text-[11px]">
                                                            <MapPinIcon className="h-3 w-3 text-gray-400" />
                                                            <span className="truncate">{e.location || 'Studio'}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 py-10">
                            <CalendarDaysIcon className="h-12 w-12 mb-3 opacity-20" />
                            <p className="text-sm italic">Không có lịch trong tuần này.</p>
                            <p className="text-xs">Bạn có thể thảnh thơi rồi!</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const LeaderboardCard: React.FC<{
    title: string;
    colorClass: string;
    items: LeaderboardItem[];
    columns: { header: string; accessor: (item: LeaderboardItem) => React.ReactNode; align?: 'left' | 'right' | 'center' }[];
}> = ({ title, colorClass, items, columns }) => {
    if (!items || items.length === 0) return null;

    return (
        <div className={`rounded-xl border shadow-sm bg-white dark:bg-gray-800 overflow-hidden flex flex-col h-full ${colorClass.replace('bg-', 'border-').replace('500', '200')}`}>
            <div className={`p-4 ${colorClass} text-white flex justify-between items-center`}>
                <h4 className="font-bold uppercase text-sm tracking-wider flex items-center gap-2">
                    <TrophyIcon className="h-4 w-4" /> {title}
                </h4>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">Top {items.length}</span>
            </div>
            <div className="p-0 flex-grow overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-900/50 text-gray-500 font-medium border-b border-gray-100 dark:border-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left w-12">#</th>
                            <th className="px-4 py-3 text-left">Nhân viên</th>
                            {columns.map((col, idx) => (
                                <th key={idx} className={`px-4 py-3 text-${col.align || 'right'}`}>{col.header}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {items.map((item, idx) => (
                            <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                <td className="px-4 py-3">
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                                        idx === 1 ? 'bg-gray-100 text-gray-600' :
                                            idx === 2 ? 'bg-orange-100 text-orange-700' : 'text-gray-400'
                                        }`}>
                                        {idx + 1}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <img src={item.avatarUrl} alt={item.name} className="w-8 h-8 rounded-full object-cover border border-gray-200" />
                                        <span className="font-medium text-gray-800 dark:text-gray-200">{item.name}</span>
                                    </div>
                                </td>
                                {columns.map((col, colIdx) => (
                                    <td key={colIdx} className={`px-4 py-3 text-${col.align || 'right'} font-bold text-gray-700 dark:text-gray-300`}>
                                        {col.accessor(item)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// --- Main Dashboard Component ---

type FilterType = 'week' | 'month' | 'quarter' | 'year' | 'custom';

const StaffDashboard: React.FC = () => {
    const { user, checkPermission } = useAuth();
    const { staffList, salaryRules } = usePersonnel();
    const { contracts, leaveRequests, monthlyAdjustments, lateEarlyRequests, otRequests, updateContract } = useContracts();
    const { actualRecords } = useSalaryData();

    // Hooks for data
    const { allEvents } = useScheduleData();

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // --- Date Filter State ---
    const [filterType, setFilterType] = useState<FilterType>('month');
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [customRange, setCustomRange] = useState({ start: '', end: '' });

    // --- New States for Overdue Modal ---
    const [isOverdueModalOpen, setIsOverdueModalOpen] = useState(false);
    const [viewingContract, setViewingContract] = useState<Contract | null>(null);
    const [focusField, setFocusField] = useState<string | null>(null);

    // Calculate effective date range based on filter
    const dateRange = useMemo(() => {
        const start = new Date(selectedDate);
        const end = new Date(selectedDate);
        let label = '';

        if (filterType === 'week') {
            const day = start.getDay();
            const diff = start.getDate() - day + (day === 0 ? -6 : 1);
            start.setDate(diff); start.setHours(0, 0, 0, 0);
            end.setDate(start.getDate() + 6); end.setHours(23, 59, 59, 999);
            label = `Tuần từ ${start.toLocaleDateString('vi-VN')} đến ${end.toLocaleDateString('vi-VN')}`;
        } else if (filterType === 'month') {
            start.setDate(1); start.setHours(0, 0, 0, 0);
            end.setMonth(end.getMonth() + 1); end.setDate(0); end.setHours(23, 59, 59, 999);
            label = `Tháng ${start.getMonth() + 1}/${start.getFullYear()}`;
        } else if (filterType === 'quarter') {
            const q = Math.floor(start.getMonth() / 3);
            start.setMonth(q * 3); start.setDate(1); start.setHours(0, 0, 0, 0);
            end.setMonth(start.getMonth() + 3); end.setDate(0); end.setHours(23, 59, 59, 999);
            label = `Quý ${q + 1}/${start.getFullYear()}`;
        } else if (filterType === 'year') {
            start.setMonth(0); start.setDate(1); start.setHours(0, 0, 0, 0);
            end.setMonth(11); end.setDate(31); end.setHours(23, 59, 59, 999);
            label = `Năm ${start.getFullYear()}`;
        } else if (filterType === 'custom') {
            if (customRange.start && customRange.end) {
                const s = new Date(customRange.start); s.setHours(0, 0, 0, 0);
                const e = new Date(customRange.end); e.setHours(23, 59, 59, 999);
                return { startDate: s, endDate: e, label: `${s.toLocaleDateString('vi-VN')} - ${e.toLocaleDateString('vi-VN')}` };
            }
        }
        return { startDate: start, endDate: end, label };
    }, [filterType, selectedDate, customRange]);

    // Calculate Data
    const { leaderboard, myStats, feedbackData, attendanceData, upcomingSchedule, overdueTasks, payrollData } = useMemo(() => {
        const stats: Record<number, LeaderboardItem> = {};

        staffList.forEach(s => {
            if (s.id === 999 || s.id === 998) return;
            if (s.title === 'Administrator' || s.team === 'System' || s.team === 'Khách hàng') return;
            if (s.name?.toLowerCase() === 'admin' || s.name === 'QTV') return;
            stats[s.id] = {
                id: s.id, name: s.name, avatarUrl: s.avatarUrl, team: s.team,
                sale: { contracts: 0, revenue: 0 },
                photo: { totalContracts: 0, totalConcepts: 0, totalEvents: 0 },
                makeup: { layouts: 0, km: 0 },
                reception: { contracts: 0, costumes: 0 }
            };
        });

        // 1. Process Contracts for Leaderboard
        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;
            const mainItem = contract.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            const createdDate = new Date(contract.creationDate);
            const inRange = createdDate >= dateRange.startDate && createdDate <= dateRange.endDate;

            // Sale
            if (inRange) {
                const saleId = contract.paymentHistory[0]?.recipientId;
                if (saleId && stats[saleId]) {
                    stats[saleId].sale.contracts++;
                    stats[saleId].sale.revenue += contract.finalAmount;
                }
            }

            // Technical Teams
            const shootDateStr = mainItem.shootDayInfo?.date;
            const engDateStr = mainItem.studioWeddingDetails?.engagementDay?.date;
            const wedDateStr = mainItem.studioWeddingDetails?.weddingDay?.date;

            const processEvent = (dateStr: string | undefined, type: 'shoot' | 'event') => {
                if (!dateStr) return;
                const d = new Date(dateStr);
                if (d >= dateRange.startDate && d <= dateRange.endDate) {
                    let staffId = undefined;
                    if (type === 'shoot') staffId = mainItem.shootDayInfo?.personnel.Photo;
                    else {
                        const dayDetails = dateStr === engDateStr ? mainItem.studioWeddingDetails?.engagementDay : mainItem.studioWeddingDetails?.weddingDay;
                        if (dayDetails?.photography?.useService) staffId = dayDetails.photography.staffId;
                    }
                    if (staffId && stats[staffId]) {
                        if (type === 'shoot') {
                            stats[staffId].photo.totalConcepts += (mainItem.shootDayInfo?.concepts?.length || 0);
                            stats[staffId].photo.totalContracts++;
                        }
                        if (type === 'event') {
                            stats[staffId].photo.totalEvents++;
                        }
                    }
                }
            };
            processEvent(shootDateStr, 'shoot');
            processEvent(engDateStr, 'event');
            processEvent(wedDateStr, 'event');
        });

        // 2. Process Feedback for Logged In User
        const feedbackItems: { customer: string; comment: string; date: string; contractId: string; bonus: number }[] = [];
        let totalBonus = 0;

        if (user && salaryRules?.bonuses?.fiveStarRating?.amount) {
            const bonusAmount = salaryRules?.bonuses?.fiveStarRating?.amount || 50000;
            contracts.forEach(c => {
                const fb = c.feedback;
                if (fb && fb.rating === 5 && c.status !== 'Đã hủy') {
                    const mainItem = c.items.find(i => i.type === 'Gói Combo');
                    const pkgCategory = (mainItem?.item as any)?.category;

                    if (pkgCategory === 'Cưới Studio') {
                        const isExplicitlyRated = fb.staffRatings?.[user.id] === 5;

                        if (isExplicitlyRated) {
                            const fbDate = new Date(fb.date);
                            // Check if feedback is recent (e.g. within current filter range OR last 30 days)
                            // For this feature "Recent Feedback", let's use last 30 days regardless of filter
                            const now = new Date();
                            const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(now.getDate() - 30);

                            if (fbDate >= thirtyDaysAgo) {
                                feedbackItems.push({
                                    customer: c.customerInfo.name,
                                    comment: fb.staffComments?.[user.id] || fb.comment || "Khách hàng hài lòng tuyệt đối!",
                                    date: fb.date,
                                    contractId: c.id,
                                    bonus: bonusAmount
                                });
                                totalBonus += bonusAmount;
                            }
                        }
                    }
                }
            });
        }

        // Sort feedback newest first
        feedbackItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        // 3. Process Attendance & Payroll for Logged In User
        let currentLeave = 0;
        let daysWorked = 0;
        let totalDaysInMonth = 26;
        let unauthorizedLeave = false;
        const maxLeave = salaryRules?.bonuses?.attendance?.maxLeaveDays || 0;
        let payroll = null;

        if (user) {
            const monthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

            payroll = calculateMonthlyStaffSalary(
                user,
                monthKey,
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

            currentLeave = payroll.totalLeaveDays;
            daysWorked = payroll.dailyAttendance.filter(d => d.status !== 'Nghỉ phép' && d.status !== 'Nghỉ không lương').length;
            totalDaysInMonth = payroll.dailyAttendance.length;

            if (currentLeave > 3) unauthorizedLeave = true;
            if (payroll.deductions > 0) unauthorizedLeave = true;
        }

        // 4. Process Schedule & Overdue (NEW)
        let upcomingSchedule: FormattedEvent[] = [];
        let overdueTasks: FormattedEvent[] = [];

        if (user) {
            const today = new Date(); today.setHours(0, 0, 0, 0);
            const nextWeek = new Date(today); nextWeek.setDate(today.getDate() + 7);
            nextWeek.setHours(23, 59, 59, 999);

            const myEvents = allEvents.filter(e => e.staff.some(s => s.id === user.id));

            overdueTasks = myEvents.filter(e => {
                // If event status explicitly says completed/done, ignore
                if (e.status?.includes('Đã hoàn thành') || e.status?.includes('Đã xong')) return false;

                const eventDate = new Date(e.date);
                eventDate.setHours(0, 0, 0, 0);
                return eventDate < today;
            });

            upcomingSchedule = myEvents.filter(e => {
                const d = new Date(e.date);
                d.setHours(0, 0, 0, 0);
                return d >= today && d <= nextWeek;
            }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        }

        const allStats = Object.values(stats);
        const myStats = user ? stats[user.id] : null;

        return {
            leaderboard: {
                sale: allStats.filter(s => s.team === 'Sale').sort((a, b) => b.sale.revenue - a.sale.revenue).slice(0, 5),
                photo: allStats.filter(s => s.team === 'Photo').sort((a, b) => b.photo.totalConcepts - a.photo.totalConcepts).slice(0, 5),
                makeup: allStats.filter(s => s.team === 'Makeup').sort((a, b) => b.makeup.layouts - a.makeup.layouts).slice(0, 5),
                reception: allStats.filter(s => s.team === 'Lễ Tân').sort((a, b) => b.reception.contracts - a.reception.contracts).slice(0, 5),
            },
            myStats,
            feedbackData: { count: feedbackItems.length, totalBonus, items: feedbackItems },
            attendanceData: {
                currentLeave,
                maxLeave,
                daysWorked,
                totalDaysInMonth,
                unauthorizedLeave
            },
            upcomingSchedule,
            overdueTasks,
            payrollData: payroll // Expose payroll calculation
        };
    }, [contracts, staffList, user, dateRange, salaryRules, actualRecords, monthlyAdjustments, allEvents, lateEarlyRequests, otRequests, leaveRequests]);

    if (!user) return null;

    // Handlers for Overdue Modal
    const handleViewContract = (contractId: string, focusField?: string) => {
        const contract = contracts.find(c => c.id === contractId);
        if (contract) {
            setViewingContract(contract);
            if (focusField) setFocusField(focusField);
            setIsOverdueModalOpen(false);
        } else {
            // Maybe it's not a contract task?
            alert('Không tìm thấy hợp đồng chi tiết hoặc đây là công việc khác.');
        }
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setViewingContract(updatedContract); // Fixed
    };


    const changeDate = (amount: number) => {
        const newDate = new Date(selectedDate);
        if (filterType === 'week') newDate.setDate(newDate.getDate() + amount * 7);
        else if (filterType === 'month') newDate.setMonth(newDate.getMonth() + amount);
        else if (filterType === 'quarter') newDate.setMonth(newDate.getMonth() + amount * 3);
        else if (filterType === 'year') newDate.setFullYear(newDate.getFullYear() + amount);
        setSelectedDate(newDate);
    };

    return (
        <div className="space-y-8 animate-fade-in pb-10 relative">
            {/* Global Contract Viewer Modal (High Z-Index) */}
            {viewingContract && (
                <div style={{ position: 'relative', zIndex: 200 }}>
                    <ContractDetailModal
                        contract={viewingContract}
                        onClose={() => { setViewingContract(null); setFocusField(null); }}
                        onUpdateContract={handleUpdateContract}
                        initialFocusField={focusField}
                    />
                </div>
            )}

            {/* Overdue Tasks Modal */}
            <OverdueTasksModal
                isOpen={isOverdueModalOpen}
                onClose={() => setIsOverdueModalOpen(false)}
                tasks={overdueTasks}
                onViewContract={handleViewContract}
            />

            {/* 1. Motivation Banner */}
            <MotivationBanner
                user={user}
                stats={myStats || null}
                salaryRules={salaryRules}
                feedbackData={feedbackData}
                attendanceData={{
                    currentLeave: attendanceData.currentLeave,
                    maxLeave: attendanceData.maxLeave,
                    daysWorked: attendanceData.daysWorked,
                    totalDaysInMonth: attendanceData.totalDaysInMonth,
                    unauthorizedLeave: attendanceData.unauthorizedLeave
                }}
                overdueCount={overdueTasks.length}
                onOpenOverdue={() => setIsOverdueModalOpen(true)}
            />

            {/* 2. Global Date Filter */}
            <div className="bg-app-card p-4 rounded-xl shadow-sm border border-app flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-2 overflow-x-auto">
                    {['week', 'month', 'quarter', 'year'].map((type) => (
                        <button
                            key={type}
                            onClick={() => setFilterType(type as FilterType)}
                            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${filterType === type ? 'bg-[var(--color-accent-600)] text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                        >
                            {type === 'week' ? 'Tuần' : type === 'month' ? 'Tháng' : type === 'quarter' ? 'Quý' : 'Năm'}
                        </button>
                    ))}
                    <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg border border-gray-200">
                        <span className="text-xs font-bold text-gray-500 pl-2">Tùy chọn:</span>
                        <input type="date" value={customRange.start} onChange={e => { setCustomRange({ ...customRange, start: e.target.value }); setFilterType('custom'); }} className="text-xs p-1 rounded border-none bg-transparent" />
                        <span className="text-gray-400">-</span>
                        <input type="date" value={customRange.end} onChange={e => { setCustomRange({ ...customRange, end: e.target.value }); setFilterType('custom'); }} className="text-xs p-1 rounded border-none bg-transparent" />
                    </div>
                </div>

                <div className="flex items-center gap-4 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg border border-blue-200 dark:border-blue-800">
                    <button onClick={() => changeDate(-1)} className="p-1 hover:bg-blue-200 rounded text-blue-600"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                    <div className="flex items-center gap-2">
                        <CalendarDaysIcon className="h-5 w-5 text-blue-600" />
                        <span className="font-bold text-blue-800 dark:text-blue-200 text-sm whitespace-nowrap">{dateRange.label}</span>
                    </div>
                    <button onClick={() => changeDate(1)} className="p-1 hover:bg-blue-200 rounded text-blue-600"><svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
                </div>
            </div>

            {/* 3. Overview Stats (Pass Date Range) */}
            {isDirector && <Overview dateRange={dateRange} />}

            {/* 4. MAIN CONTENT AREA: LEADERBOARD + PERSONAL PANEL */}
            <div>
                <div className="flex items-center gap-3 mb-6">
                    <h3 className="text-2xl font-bold text-app-primary">Bảng Xếp Hạng ({dateRange.label})</h3>
                    <div className="h-px bg-gray-200 flex-grow"></div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                    {/* LEFT COLUMN: LEADERBOARDS (2/3 width) */}
                    <div className="xl:col-span-2 space-y-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {(isDirector || user.team === 'Sale') && (
                                <LeaderboardCard
                                    title="Best Sellers" colorClass="bg-teal-500" items={leaderboard.sale}
                                    columns={[
                                        { header: 'Hợp đồng', accessor: (i) => i.sale.contracts },
                                        { header: 'Doanh thu', accessor: (i) => `${(i.sale.revenue / 1000000).toFixed(1)} tr` }
                                    ]}
                                />
                            )}

                            {(isDirector || user.team === 'Photo') && (
                                <LeaderboardCard
                                    title="Top Photographers" colorClass="bg-blue-500" items={leaderboard.photo}
                                    columns={[
                                        { header: 'Tổng HĐ', accessor: (i) => i.photo.totalContracts + i.photo.totalEvents, align: 'center' },
                                        { header: 'Tổng Concept', accessor: (i) => i.photo.totalConcepts, align: 'center' },
                                        { header: 'Tổng Buổi Tiệc', accessor: (i) => i.photo.totalEvents, align: 'center' }
                                    ]}
                                />
                            )}

                            {(isDirector || user.team === 'Makeup') && (
                                <LeaderboardCard
                                    title="Team Makeup" colorClass="bg-rose-500" items={leaderboard.makeup}
                                    columns={[
                                        { header: 'Layout', accessor: (i) => i.makeup.layouts },
                                        { header: 'Km Di chuyển', accessor: (i) => i.makeup.km }
                                    ]}
                                />
                            )}

                            {(isDirector || user.team === 'Lễ Tân') && (
                                <LeaderboardCard
                                    title="Team Lễ Tân" colorClass="bg-orange-500" items={leaderboard.reception}
                                    columns={[
                                        { header: 'HĐ Phụ trách', accessor: (i) => i.reception.contracts },
                                        { header: 'Trang phục', accessor: (i) => i.reception.costumes }
                                    ]}
                                />
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN: PERSONAL SUMMARY (1/3 width) */}
                    <div className="xl:col-span-1">
                        <PersonalSummaryPanel
                            user={user}
                            upcomingEvents={upcomingSchedule}
                            overdueEvents={overdueTasks}
                            recentFeedback={feedbackData.items}
                            payrollData={payrollData}
                            onViewContract={handleViewContract}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StaffDashboard;
