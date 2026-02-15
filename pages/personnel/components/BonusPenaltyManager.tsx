
import React, { useState, useMemo, useEffect } from 'react';
import { useContracts, usePersonnel } from '../../../contexts/AppContext';
import { useFinancialContext } from '../../../contexts/FinancialContext';
import { Contract, Staff, ComboPackage, PenaltyRule } from '../../../types';
import { TEAMS, TEAM_TRANSLATIONS } from '../../../constants';
import {
    GiftIcon,
    ExclamationTriangleIcon,
    SearchIcon,
    CalendarDaysIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    StarIcon,
    ClockIcon,
    FilterIcon,
    PlusIcon,
    TrashIcon
} from '../../contracts/components/shared/Icons';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { useAuth } from '../../../contexts/AuthContext';

const PENALTY_GROUP_LABELS: Record<string, string> = {
    'time_attendance': '1. Giờ giấc & Tác phong',
    'sales_process': '2. Quy trình Tiếp khách & Chốt HĐ',
    'service_quality': '3. Chất lượng Dịch vụ',
    'asset_management': '4. Quản lý Tài sản & Đạo cụ',
    'file_data': '5. File ảnh & Dữ liệu',
    'retouch_handover': '6. Chỉnh sửa & Bàn giao',
    'customer_service': '7. CSKH & Xử lý khiếu nại',
    'discipline_security': '8. Kỷ luật & Bảo mật'
};

interface BonusPenaltyItem {
    id: string;
    date: string;
    staffId: number;
    team: string; // Added Team field
    contractId: string;
    customerName: string;
    type: 'bonus' | 'penalty';
    subType: 'rating_5' | 'rating_1' | 'late_edit' | 'late_print' | 'kpi_sale';
    amount: number;
    reason: string;
    customerComment?: string;
    details?: string;
}



const getTeamBadgeColor = (team: string) => {
    switch (team) {
        case 'Sale': return 'bg-teal-100 text-teal-800 border-teal-200';
        case 'Photo': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'Makeup': return 'bg-pink-100 text-pink-800 border-pink-200';
        case 'Lễ Tân': return 'bg-orange-100 text-orange-800 border-orange-200';
        case 'Hậu kỳ': return 'bg-purple-100 text-purple-800 border-purple-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
};

interface BonusPenaltyManagerProps {
    initialFilters?: {
        staffId?: string;
        month?: string;
        type?: 'bonus' | 'penalty' | 'all';
    } | null;
}

const BonusPenaltyManager: React.FC<BonusPenaltyManagerProps> = ({ initialFilters }) => {
    const { contracts } = useContracts();
    const { staffList, salaryRules } = usePersonnel();
    const { manualBonusPenalties, addManualBonusPenalty, deleteManualBonusPenalty } = useFinancialContext();
    const { user } = useAuth();

    // --- FILTERS ---
    const [timeFilterMode, setTimeFilterMode] = useState<'month' | 'year' | 'range'>('month');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    });
    const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [staffFilter, setStaffFilter] = useState('');
    const [teamFilter, setTeamFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState<'all' | 'bonus' | 'penalty'>('all');
    const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});

    // --- MANUAL ENTRY FORM ---
    const [showAddForm, setShowAddForm] = useState(false);
    const [formType, setFormType] = useState<'bonus' | 'penalty'>('penalty');
    const [formStaffId, setFormStaffId] = useState('');
    const [formAmount, setFormAmount] = useState(0);
    const [formReason, setFormReason] = useState('');
    const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [formPenaltyRuleId, setFormPenaltyRuleId] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Build flat list of all penalty rules for suggestion dropdown
    const allPenaltyRules = useMemo(() => {
        if (!salaryRules?.penalties) return [];
        const rules: { groupId: string; groupLabel: string; ruleId: string; content: string; amount: number }[] = [];
        Object.entries(salaryRules.penalties).forEach(([groupId, groupRules]: [string, any]) => {
            const groupLabel = PENALTY_GROUP_LABELS[groupId] || groupId;
            (groupRules as any[]).forEach((rule: any) => {
                rules.push({ groupId, groupLabel, ruleId: rule.id, content: rule.content, amount: rule.amount });
            });
        });
        return rules;
    }, [salaryRules]);

    const handleSelectPenaltyRule = (ruleId: string) => {
        setFormPenaltyRuleId(ruleId);
        const rule = allPenaltyRules.find(r => r.ruleId === ruleId);
        if (rule) {
            setFormAmount(rule.amount);
            setFormReason(rule.content);
            setFormType('penalty');
        }
    };

    const handleSaveManualEntry = async () => {
        if (!formStaffId || !formReason || formAmount <= 0) return;
        setIsSaving(true);
        const staffMember = staffList.find(s => s.id === Number(formStaffId));
        const entry = {
            id: `mbp-${Date.now()}`,
            type: formType,
            staffId: Number(formStaffId),
            staffName: staffMember?.name || 'Unknown',
            team: staffMember?.team || 'Unknown',
            amount: formAmount,
            reason: formReason,
            date: formDate,
            penaltyRuleId: formPenaltyRuleId || undefined,
            createdBy: user?.name || 'System',
            createdAt: new Date().toISOString()
        };
        await addManualBonusPenalty(entry);
        // Reset form
        setFormStaffId('');
        setFormAmount(0);
        setFormReason('');
        setFormPenaltyRuleId('');
        setFormDate(new Date().toISOString().split('T')[0]);
        setShowAddForm(false);
        setIsSaving(false);
    };

    // --- APPLY INITIAL FILTERS (DRILL-DOWN) ---
    // This effect ensures that when the user clicks from Consolidated Payroll, 
    // the filters are updated to show the exact context (Month + Staff).
    useEffect(() => {
        if (initialFilters) {
            if (initialFilters.month) {
                setTimeFilterMode('month');
                setSelectedMonth(initialFilters.month);
            }
            if (initialFilters.staffId) {
                setStaffFilter(initialFilters.staffId);
            }
            if (initialFilters.type) {
                setTypeFilter(initialFilters.type);
            }
        }
    }, [initialFilters]);

    const staffMap = useMemo(() => new Map(staffList.map(s => [s.id, s.name])), [staffList]);

    // --- HELPER TO GET PENALTY AMOUNT ---
    const getPenaltyAmount = (groupId: string, ruleId: string, defaultAmount: number): number => {
        if (!salaryRules?.penalties) return defaultAmount;
        const group = salaryRules.penalties[groupId];
        if (!group) return defaultAmount;
        const rule = group.find(r => r.id === ruleId);
        return rule ? rule.amount : defaultAmount;
    };

    // --- HELPER TO GET TEAM ---
    const getStaffTeam = (staffId: number): string => {
        const staff = staffList.find(s => s.id === staffId);
        return staff ? staff.team : 'Unknown';
    };

    // --- DATA PROCESSING LOGIC ---
    const items = useMemo(() => {
        const result: BonusPenaltyItem[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Define Date Range
        let start: Date, end: Date;
        if (timeFilterMode === 'month') {
            const [y, m] = selectedMonth.split('-').map(Number);
            start = new Date(y, m - 1, 1);
            end = new Date(y, m, 0); end.setHours(23, 59, 59, 999);
        } else if (timeFilterMode === 'year') {
            start = new Date(Number(selectedYear), 0, 1);
            end = new Date(Number(selectedYear), 11, 31); end.setHours(23, 59, 59, 999);
        } else {
            start = startDate ? new Date(startDate) : new Date(0);
            end = endDate ? new Date(endDate) : new Date(8640000000000000);
            if (endDate) end.setHours(23, 59, 59, 999);
        }

        const isDateInRange = (dStr: string | undefined) => {
            if (!dStr) return false;
            const d = new Date(dStr);
            return d >= start && d <= end;
        };

        // 1. ITERATE CONTRACTS
        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;

            const mainItem = contract.items.find(i => i.type === 'Gói Combo');
            const pkg = mainItem?.item as ComboPackage;

            // --- A. FEEDBACK CHECK ---
            if (contract.feedback && isDateInRange(contract.feedback.date)) {
                const fb = contract.feedback;

                // 1. General Rating (Nếu không có đánh giá chi tiết, áp dụng cho Sale)
                if (fb.rating === 1 && (!fb.staffRatings || Object.keys(fb.staffRatings).length === 0)) {
                    const saleId = contract.paymentHistory[0]?.recipientId;
                    if (saleId) {
                        const amount = getPenaltyAmount('service_quality', 'service_attitude', 100000);
                        result.push({
                            id: `pen-fb-1-${contract.id}`,
                            date: fb.date,
                            staffId: saleId,
                            team: getStaffTeam(saleId),
                            contractId: contract.id,
                            customerName: contract.customerInfo.name,
                            type: 'penalty',
                            subType: 'rating_1',
                            amount: amount,
                            reason: 'Khách đánh giá 1 sao (Chất lượng kém)',
                            customerComment: fb.comment
                        });
                    }
                }

                // 2. Specific Staff Ratings (Logic chính)
                if (fb.staffRatings) {
                    Object.entries(fb.staffRatings).forEach(([sId, rating]) => {
                        const staffId = Number(sId);
                        if (rating === 1) {
                            const amount = getPenaltyAmount('service_quality', 'service_attitude', 100000);
                            result.push({
                                id: `pen-fb-staff-${contract.id}-${staffId}`,
                                date: fb.date,
                                staffId: staffId,
                                team: getStaffTeam(staffId),
                                contractId: contract.id,
                                customerName: contract.customerInfo.name,
                                type: 'penalty',
                                subType: 'rating_1',
                                amount: amount,
                                reason: 'Khách đánh giá nhân viên 1 sao',
                                customerComment: fb.staffComments?.[staffId] || fb.comment
                            });
                        } else if (rating === 5) {
                            if (pkg?.category === 'Cưới Studio') {
                                result.push({
                                    id: `bon-fb-staff-${contract.id}-${staffId}`,
                                    date: fb.date,
                                    staffId: staffId,
                                    team: getStaffTeam(staffId),
                                    contractId: contract.id,
                                    customerName: contract.customerInfo.name,
                                    type: 'bonus',
                                    subType: 'rating_5',
                                    amount: salaryRules?.bonuses?.fiveStarRating?.amount || 50000,
                                    reason: `Khách đánh giá nhân viên 5 sao - Hợp đồng ${contract.id}`,
                                    customerComment: fb.staffComments?.[staffId] || fb.comment
                                });
                            }
                        }
                    });
                }
            }

            // --- B. LATE DELIVERY CHECK ---
            if (mainItem?.productHandoverInfo) {
                const handover = mainItem.productHandoverInfo;
                const history = handover.progressHistory || [];

                const getCompletionDate = (targetStatus: string[]) => {
                    const entry = [...history].reverse().find(h => targetStatus.includes(h.status));
                    return entry ? new Date(entry.date) : (contract.status === 'Hoàn thành' ? new Date() : null);
                };

                // B1. Edited Photos Late
                if (handover.editedPhotoInfo.returnDate) {
                    const deadline = new Date(handover.editedPhotoInfo.returnDate);
                    deadline.setHours(23, 59, 59, 999);

                    if (deadline >= start && deadline <= end) {
                        const actualDoneDate = getCompletionDate(['Đã sửa chờ kiểm tra', 'Sửa OK Chờ gửi in', 'Bàn giao khách hàng ok']);
                        const isLate = !actualDoneDate ? (today > deadline) : (actualDoneDate > deadline);

                        if (isLate && handover.assignedStaffId) {
                            const amount = getPenaltyAmount('file_data', 'file_deadline', 100000);
                            const daysLate = actualDoneDate
                                ? Math.ceil((actualDoneDate.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24))
                                : Math.ceil((today.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24));

                            result.push({
                                id: `pen-late-edit-${contract.id}`,
                                date: handover.editedPhotoInfo.returnDate,
                                staffId: handover.assignedStaffId,
                                team: getStaffTeam(handover.assignedStaffId),
                                contractId: contract.id,
                                customerName: contract.customerInfo.name,
                                type: 'penalty',
                                subType: 'late_edit',
                                amount: amount,
                                reason: 'Trễ hạn trả ảnh sửa',
                                details: `Trễ ${daysLate} ngày (Hạn: ${deadline.toLocaleDateString('vi-VN')})`
                            });
                        }
                    }
                }

                // B2. Printed Products Late
                if (handover.printedProductInfo.returnDate) {
                    const deadline = new Date(handover.printedProductInfo.returnDate);
                    deadline.setHours(23, 59, 59, 999);

                    if (deadline >= start && deadline <= end) {
                        const actualDoneDate = getCompletionDate(['Bàn giao khách hàng ok']);
                        const isLate = !actualDoneDate ? (today > deadline) : (actualDoneDate > deadline);

                        if (isLate) {
                            // UPDATED LOGIC: Prioritize Reception Staff
                            let responsibleId = mainItem.studioWeddingDetails?.weddingDay?.receptionStaffId
                                || mainItem.studioWeddingDetails?.engagementDay?.receptionStaffId
                                || mainItem.shootDayInfo?.personnel?.['Lễ Tân'];

                            // Fallback: Check if creator is Reception
                            if (!responsibleId && contract.paymentHistory[0]?.recipientId) {
                                const creator = staffList.find(s => s.id === contract.paymentHistory[0].recipientId);
                                if (creator && creator.team === 'Lễ Tân') {
                                    responsibleId = creator.id;
                                }
                            }

                            if (responsibleId) {
                                const amount = getPenaltyAmount('customer_service', 'cs_prep', 100000);
                                const daysLate = actualDoneDate
                                    ? Math.ceil((actualDoneDate.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24))
                                    : Math.ceil((today.getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24));

                                result.push({
                                    id: `pen-late-print-${contract.id}`,
                                    date: handover.printedProductInfo.returnDate,
                                    staffId: responsibleId,
                                    team: getStaffTeam(responsibleId),
                                    contractId: contract.id,
                                    customerName: contract.customerInfo.name,
                                    type: 'penalty',
                                    subType: 'late_print',
                                    amount: amount,
                                    reason: 'Trễ hạn trả ảnh in (Lỗi Lễ tân)',
                                    details: `Trễ ${daysLate} ngày (Hạn: ${deadline.toLocaleDateString('vi-VN')})`
                                });
                            }
                        }
                    }
                }
            }
        });

        // 2. KPI SALES BONUS
        if (timeFilterMode === 'month') {
            const saleStats: Record<number, number> = {};
            contracts.forEach(c => {
                if (c.status !== 'Đã hủy' && isDateInRange(c.creationDate)) {
                    const saleId = c.paymentHistory[0]?.recipientId;
                    if (saleId) saleStats[saleId] = (saleStats[saleId] || 0) + 1;
                }
            });

            Object.entries(saleStats).forEach(([sId, count]) => {
                const staffId = Number(sId);
                const staff = staffList.find(s => s.id === staffId);
                if (staff?.team === 'Sale') {
                    const tiers = [...(salaryRules?.bonuses?.kpi?.sale || [])].sort((a, b) => b.threshold - a.threshold);
                    const achieved = tiers.find(t => count >= t.threshold);
                    if (achieved) {
                        result.push({
                            id: `bon-kpi-sale-${staffId}-${selectedMonth}`,
                            date: selectedMonth + '-28',
                            staffId: staffId,
                            team: 'Sale',
                            contractId: 'KPI Tháng',
                            customerName: '---',
                            type: 'bonus',
                            subType: 'kpi_sale',
                            amount: achieved.amount,
                            reason: `Đạt KPI Doanh số tháng: ${count} Hợp đồng`,
                            details: `Đã chốt ${count} hợp đồng (Mốc ${achieved.threshold})`
                        });
                    }
                }
            });
        }

        // --- 3. MERGE MANUAL ENTRIES ---
        (manualBonusPenalties || []).forEach(entry => {
            const d = entry.data || entry;
            if (!d.date) return;
            // Check date range
            const entryDate = new Date(d.date);
            if (entryDate < start || entryDate > end) return;

            result.push({
                id: d.id || entry.id,
                date: d.date,
                staffId: d.staffId,
                team: d.team || getStaffTeam(d.staffId),
                contractId: 'Thủ công',
                customerName: d.createdBy || '---',
                type: d.type,
                subType: 'manual' as any,
                amount: d.amount,
                reason: d.reason,
                details: undefined,
                isManual: true
            } as any);
        });

        // --- FILTERING ---
        return result.filter(item => {
            if (staffFilter && String(item.staffId) !== staffFilter) return false;
            if (teamFilter !== 'all' && item.team !== teamFilter) return false;
            if (typeFilter !== 'all' && item.type !== typeFilter) return false;
            return true;
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    }, [contracts, staffList, timeFilterMode, selectedMonth, selectedYear, startDate, endDate, staffFilter, teamFilter, typeFilter, salaryRules, manualBonusPenalties]);

    const stats = useMemo(() => {
        return items.reduce((acc, item) => {
            if (item.type === 'bonus') acc.totalBonus += item.amount;
            else acc.totalPenalty += item.amount;
            return acc;
        }, { totalBonus: 0, totalPenalty: 0 });
    }, [items]);

    const toggleComment = (id: string) => {
        setExpandedComments(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const inputClass = "block w-full rounded-md border-app bg-white dark:bg-gray-800 shadow-sm focus:border-purple-500 focus:ring-purple-500 text-sm p-1.5 text-app-primary";

    const handleDeleteManual = async (id: string) => {
        if (!confirm('Bạn có chắc muốn xóa mục thưởng/phạt này?')) return;
        await deleteManualBonusPenalty(id);
    };

    return (
        <div className="space-y-6 animate-fade-in h-full flex flex-col">
            {/* Header & Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-app flex items-center gap-4">
                    <div className="p-3 bg-purple-100 text-purple-600 rounded-full">
                        <GiftIcon className="h-8 w-8" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase">Tổng Tiền Thưởng</p>
                        <p className="text-2xl font-bold text-purple-600">{stats.totalBonus.toLocaleString()} đ</p>
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-app flex items-center gap-4">
                    <div className="p-3 bg-red-100 text-red-600 rounded-full">
                        <ExclamationTriangleIcon className="h-8 w-8" />
                    </div>
                    <div>
                        <p className="text-xs font-bold text-gray-500 uppercase">Tổng Tiền Phạt</p>
                        <p className="text-2xl font-bold text-red-600">{stats.totalPenalty.toLocaleString()} đ</p>
                    </div>
                </div>
                <div className="flex items-center justify-end">
                    <button
                        onClick={() => setShowAddForm(!showAddForm)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm ${showAddForm
                                ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700'
                            }`}
                    >
                        <PlusIcon className="h-4 w-4" />
                        {showAddForm ? 'Đóng' : '+ Thêm thủ công'}
                    </button>
                </div>
            </div>

            {/* --- MANUAL ADD FORM --- */}
            {showAddForm && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-5 rounded-xl border border-blue-200 dark:border-blue-800 shadow-sm shrink-0 animate-fade-in">
                    <h4 className="text-sm font-bold text-blue-800 dark:text-blue-200 mb-4 flex items-center gap-2">
                        ✏️ Thêm Thưởng / Phạt Thủ Công
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Type Toggle */}
                        <div>
                            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Loại</label>
                            <div className="flex bg-white dark:bg-gray-800 rounded-lg p-1 border border-app">
                                <button
                                    onClick={() => { setFormType('penalty'); setFormPenaltyRuleId(''); setFormReason(''); setFormAmount(0); }}
                                    className={`flex-1 py-2 rounded-md text-xs font-bold transition-all ${formType === 'penalty' ? 'bg-red-100 text-red-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >⚠ Phạt</button>
                                <button
                                    onClick={() => { setFormType('bonus'); setFormPenaltyRuleId(''); setFormReason(''); setFormAmount(0); }}
                                    className={`flex-1 py-2 rounded-md text-xs font-bold transition-all ${formType === 'bonus' ? 'bg-purple-100 text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >🎁 Thưởng</button>
                            </div>
                        </div>

                        {/* Staff Select */}
                        <div>
                            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Nhân viên</label>
                            <SmartSearchSelect
                                value={formStaffId}
                                onChange={setFormStaffId}
                                options={staffList.filter(s => s.id !== 999 && s.id !== 998).map(s => ({ value: String(s.id), label: `${s.name} (${TEAM_TRANSLATIONS[s.team] || s.team})` }))}
                                placeholder="Chọn nhân viên..."
                                className={inputClass}
                            />
                        </div>

                        {/* Date */}
                        <div>
                            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Ngày</label>
                            <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} className={inputClass} />
                        </div>

                        {/* Penalty Rule Suggestion (only for 'penalty' type) */}
                        {formType === 'penalty' && (
                            <div>
                                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Chọn lỗi (gợi ý)</label>
                                <select
                                    value={formPenaltyRuleId}
                                    onChange={e => handleSelectPenaltyRule(e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">-- Chọn lỗi từ chính sách --</option>
                                    {Object.entries(salaryRules?.penalties || {}).map(([groupId, groupRules]: [string, any]) => (
                                        <optgroup key={groupId} label={PENALTY_GROUP_LABELS[groupId] || groupId}>
                                            {(groupRules as any[]).map((rule: any) => (
                                                <option key={rule.id} value={rule.id}>
                                                    {rule.content} ({rule.amount.toLocaleString()}đ)
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Reason */}
                        <div className={formType === 'bonus' ? 'md:col-span-2' : 'md:col-span-2'}>
                            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Lý do</label>
                            <input
                                type="text"
                                value={formReason}
                                onChange={e => setFormReason(e.target.value)}
                                placeholder={formType === 'penalty' ? 'Mô tả lỗi vi phạm...' : 'Lý do thưởng...'}
                                className={inputClass}
                            />
                        </div>

                        {/* Amount */}
                        <div>
                            <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1">Số tiền (đ)</label>
                            <input
                                type="number"
                                value={formAmount || ''}
                                onChange={e => setFormAmount(Number(e.target.value))}
                                placeholder="100,000"
                                className={inputClass}
                                min={0}
                                step={10000}
                            />
                        </div>

                        {/* Save Button */}
                        <div className="flex items-end">
                            <button
                                onClick={handleSaveManualEntry}
                                disabled={isSaving || !formStaffId || !formReason || formAmount <= 0}
                                className="w-full py-2 px-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-sm rounded-lg hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                            >
                                {isSaving ? '⏳ Đang lưu...' : '💾 Lưu'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="bg-app-card p-4 rounded-lg border border-app shadow-sm shrink-0">
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex items-center bg-app-bg rounded-md border border-app p-0.5">
                        <select value={timeFilterMode} onChange={e => setTimeFilterMode(e.target.value as any)} className="bg-transparent border-none text-xs font-bold focus:ring-0 cursor-pointer text-app-primary py-1 pl-2 pr-6">
                            <option value="month">Theo Tháng</option>
                            <option value="year">Theo Năm</option>
                            <option value="range">Khoảng ngày</option>
                        </select>
                        <div className="w-px h-6 bg-gray-300 mx-1"></div>
                        {timeFilterMode === 'month' && <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary" />}
                        {timeFilterMode === 'year' && (
                            <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        )}
                        {timeFilterMode === 'range' && (
                            <div className="flex items-center gap-1 px-1">
                                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary w-24" />
                                <span className="text-gray-400">-</span>
                                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary w-24" />
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <FilterIcon className="h-4 w-4 text-gray-400" />
                        <select value={teamFilter} onChange={e => setTeamFilter(e.target.value)} className="p-1.5 border rounded-md text-sm bg-app-bg text-app-primary focus:ring-blue-500 min-w-[120px]">
                            <option value="all">Tất cả bộ phận</option>
                            {TEAMS.map(team => <option key={team} value={team}>{TEAM_TRANSLATIONS[team] || team}</option>)}
                        </select>
                    </div>

                    <div className="w-40">
                        <SmartSearchSelect
                            value={staffFilter}
                            onChange={setStaffFilter}
                            options={[{ value: '', label: 'Tất cả nhân viên' }, ...staffList.map(s => ({ value: String(s.id), label: s.name }))]}
                            placeholder="Lọc nhân viên..."
                            className={inputClass}
                        />
                    </div>

                    <div className="flex bg-app-bg rounded-md p-1 border border-app h-[34px]">
                        {['all', 'bonus', 'penalty'].map(t => (
                            <button
                                key={t}
                                onClick={() => setTypeFilter(t as any)}
                                className={`px-3 rounded text-xs font-bold transition-all ${typeFilter === t
                                    ? 'bg-white dark:bg-gray-600 shadow-sm ' + (t === 'bonus' ? 'text-purple-600' : t === 'penalty' ? 'text-red-600' : 'text-gray-800')
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {t === 'all' ? 'Tất cả' : t === 'bonus' ? 'Thưởng' : 'Phạt'}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-app overflow-hidden flex-grow flex flex-col min-h-0">
                <div className="overflow-x-auto flex-grow custom-scrollbar">
                    <table className="w-full text-sm text-left text-app-secondary">
                        <thead className="text-xs uppercase bg-gray-50 dark:bg-gray-900 text-gray-500 font-bold border-b border-app sticky top-0 z-10 shadow-sm">
                            <tr>
                                <th className="px-6 py-3 w-28">Ngày</th>
                                <th className="px-6 py-3">Nhân viên</th>
                                <th className="px-6 py-3">Bộ phận</th>
                                <th className="px-6 py-3">Phân loại</th>
                                <th className="px-6 py-3">Lý do / Hợp đồng</th>
                                <th className="px-6 py-3 text-right">Số tiền</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {items.length > 0 ? items.map((item) => {
                                const staff = staffMap.get(item.staffId);
                                return (
                                    <tr key={item.id} className="hover:bg-app-hover transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs">{new Date(item.date).toLocaleDateString('vi-VN')}</td>
                                        <td className="px-6 py-4 font-bold text-app-primary">{staff || 'Unknown'}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${getTeamBadgeColor(item.team)}`}>
                                                {TEAM_TRANSLATIONS[item.team] || item.team}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <span className={`px-2 py-1 rounded text-[10px] font-bold border uppercase flex items-center w-fit gap-1 ${item.type === 'bonus' ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                                    {item.type === 'bonus' ? <GiftIcon className="h-3 w-3" /> : <ExclamationTriangleIcon className="h-3 w-3" />}
                                                    {(item as any).subType === 'manual' ? (item.type === 'bonus' ? 'Thưởng' : 'Phạt') :
                                                        item.subType === 'rating_5' ? 'Feedback 5★' :
                                                            item.subType === 'rating_1' ? 'Feedback 1★' :
                                                                item.subType === 'late_edit' ? 'Trễ File Sửa' :
                                                                    item.subType === 'late_print' ? 'Trễ Ảnh In' : 'KPI Doanh số'}
                                                </span>
                                                {(item as any).isManual && (
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-700 border border-blue-200">✏️ Thủ công</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-1.5">
                                                    {/* Visual Indicator for Rating */}
                                                    {item.subType === 'rating_5' && (
                                                        <div className="flex text-yellow-400">
                                                            {[1, 2, 3, 4, 5].map(i => <StarIcon key={i} className="h-3 w-3" />)}
                                                        </div>
                                                    )}
                                                    {item.subType === 'rating_1' && (
                                                        <div className="flex text-gray-300">
                                                            <StarIcon className="h-3 w-3 text-red-500" />
                                                            {[2, 3, 4, 5].map(i => <StarIcon key={i} className="h-3 w-3" />)}
                                                        </div>
                                                    )}
                                                    <span className="font-semibold text-app-primary">{item.reason}</span>
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                                    <span className="bg-gray-100 px-1.5 py-0.5 rounded font-mono text-[10px]">{(item as any).isManual ? 'Nhập bởi:' : 'HĐ:'} {item.contractId === 'Thủ công' ? item.customerName : item.contractId}</span>
                                                    {item.contractId !== 'Thủ công' && <span>{item.customerName}</span>}
                                                </div>
                                                {item.details && <span className="text-xs text-red-500 mt-1 font-medium">{item.details}</span>}

                                                {item.customerComment && (
                                                    <div className="mt-2">
                                                        <button
                                                            onClick={() => toggleComment(item.id)}
                                                            className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 font-bold"
                                                        >
                                                            {expandedComments[item.id] ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />}
                                                            {expandedComments[item.id] ? 'Ẩn đánh giá' : 'Xem đánh giá của khách'}
                                                        </button>
                                                        {expandedComments[item.id] && (
                                                            <div className="mt-1 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 text-xs italic text-gray-700 dark:text-gray-300">
                                                                "{item.customerComment}"
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-end gap-2">
                                                <span className={`font-mono font-bold ${item.type === 'bonus' ? 'text-purple-600' : 'text-red-600'}`}>
                                                    {item.type === 'bonus' ? '+' : '-'}{item.amount.toLocaleString()} đ
                                                </span>
                                                {(item as any).isManual && (
                                                    <button
                                                        onClick={() => handleDeleteManual(item.id)}
                                                        className="p-1 rounded hover:bg-red-100 text-red-400 hover:text-red-600 transition-colors"
                                                        title="Xóa"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr><td colSpan={6} className="p-12 text-center text-gray-400 italic">Không có dữ liệu thưởng phạt trong giai đoạn này.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default BonusPenaltyManager;
