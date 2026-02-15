
import React, { useState, useEffect, useMemo } from 'react';
import { SalaryRules, ComboCategory, KPITier, PhotoSalaryRule, SingleService, SalaryRuleVersion, PenaltyRule, TeamConfig, StaffRankConfig } from '../../../types';
import { COMBO_CATEGORIES } from '../../../constants';
import { TEAM_TRANSLATIONS } from '../../../constants';
import { useSettingsContext } from '../../../contexts/SettingsContext';

import { initialSingleServices } from '../../../data/pricing/singleServices';
import { initialSalaryRuleHistory, initialSalaryRules } from '../../../data/salaryRules';
import CurrencyInput from '../../../components/CurrencyInput';
import { useAuth } from '../../../contexts/AuthContext';
import { getVietnamDateString } from '../../../utils/dateUtils';
import {
    BanknotesIcon,
    TrophyIcon,
    ClockIcon,
    DocumentTextIcon,
    PlusIcon,
    TrashIcon,
    SparklesIcon,
    CameraIcon,
    StarIcon,
    HeartIcon,
    MapPinIcon,
    UserGroupIcon,
    BriefcaseIcon,
    AcademicCapIcon,
    CalendarDaysIcon,
    EyeIcon,
    ExclamationTriangleIcon
} from '../../contracts/components/shared/Icons';

interface SalaryStructureProps {
    rules: SalaryRules;
    setRules: React.Dispatch<React.SetStateAction<SalaryRules>>;
}

type StructureTab = 'salary_product' | 'bonus' | 'penalty'; // Added penalty tab
type StaffTypeTab = 'Official' | 'Freelancer' | 'Apprentice';
// type TeamTab = 'Sale' | 'Reception' | 'Photo' | 'Makeup' | 'SingleServices'; // OLD
type TeamTab = string; // Dynamic
type FreelancerTab = 'Reception' | 'Photo' | 'Makeup' | 'General';

const PENALTY_GROUP_LABELS: Record<string, string> = {
    'time_attendance': '1. Giờ giấc & Tác phong',
    'sales_process': '2. Quy trình Tiếp khách & Chốt HĐ',
    'service_quality': '3. Chất lượng Dịch vụ (Buổi chụp)',
    'asset_management': '4. Quản lý Tài sản & Đạo cụ',
    'file_data': '5. File ảnh & Dữ liệu',
    'retouch_handover': '6. Chỉnh sửa & Bàn giao',
    'customer_service': '7. CSKH & Xử lý khiếu nại',
    'discipline_security': '8. Kỷ luật & Bảo mật'
};

const PAYMENT_PHASE_OPTIONS = [
    { value: 'contract_signing', label: 'Khi Ký hợp đồng' },
    { value: 'after_deposit', label: 'Sau khi Khách cọc' },
    { value: 'after_shoot', label: 'Ngày Chụp (Sau khi chụp)' },
    { value: 'edited_photo_delivery', label: 'Ngày trả ảnh sửa (Bàn giao SP)' },
    { value: 'engagement_return', label: 'Ngày trả đồ Ăn hỏi' },
    { value: 'wedding_return', label: 'Ngày trả đồ Cưới' },
    { value: 'after_delivery', label: 'Hoàn thành hợp đồng (Trả sản phẩm)' },
];

const SalaryStructure: React.FC<SalaryStructureProps> = ({ rules, setRules }) => {
    const { user } = useAuth();
    const { teams, setTeams, payrollSettings, setPayrollSettings, comboPackages } = useSettingsContext();
    const [localRules, setLocalRules] = useState<SalaryRules>(rules);
    const [activeTab, setActiveTab] = useState<StructureTab>('salary_product');
    const [history, setHistory] = useState<SalaryRuleVersion[]>(initialSalaryRuleHistory);
    const [showHistoryModal, setShowHistoryModal] = useState(false);

    const [staffTypeTab, setStaffTypeTab] = useState<StaffTypeTab>('Official');
    const [activeTeamTab, setActiveTeamTab] = useState<TeamTab>(teams.length > 0 ? teams[0].id : 'sale');
    const [activeFreelancerTab, setActiveFreelancerTab] = useState<FreelancerTab>('Photo');
    const [selectedRankId, setSelectedRankId] = useState<string | null>(null);

    // Rank system data
    const staffRanks = useMemo(() => (localRules.staffRanks || []).sort((a: StaffRankConfig, b: StaffRankConfig) => a.order - b.order), [localRules.staffRanks]);
    const rankOverrides = localRules.rankSalaryOverrides || {};

    // --- LOAD SINGLE SERVICES FOR MAKEUP SYNC DISPLAY ---
    const [singleServices, setSingleServices] = useState<SingleService[]>([]);

    useEffect(() => {
        try {
            const saved = localStorage.getItem('ss-pro-app-singleServices');
            setSingleServices(saved ? JSON.parse(saved) : initialSingleServices);
        } catch {
            setSingleServices(initialSingleServices);
        }
    }, []);

    // --- ROLE BASED ACCESS ---
    const isFreelancer = user?.title === 'Freelancer';
    const isManager = ['Giám Đốc', 'Phó giám đốc', 'Leader'].includes(user?.title || '');
    const canEdit = isManager; // Only managers can edit

    useEffect(() => {
        if (isFreelancer && user) {
            setStaffTypeTab('Freelancer');
            if (user.team === 'Photo' || user.team === 'Hậu kỳ') setActiveFreelancerTab('Photo');
            else if (user.team === 'Makeup') setActiveFreelancerTab('Makeup');
            else if (user.team === 'Lễ Tân') setActiveFreelancerTab('Reception');
        }
    }, [isFreelancer, user]);

    useEffect(() => {
        setLocalRules(rules);
    }, [rules]);

    // --- DYNAMIC CONFIGURATION STATE ---
    const allCategories: ComboCategory[] = useMemo(() => {
        if (comboPackages && comboPackages.length > 0) {
            const uniqueCats = Array.from(new Set(comboPackages.map((p: any) => p.category).filter(Boolean)));
            return uniqueCats.length > 0 ? uniqueCats as ComboCategory[] : COMBO_CATEGORIES;
        }
        return COMBO_CATEGORIES;
    }, [comboPackages]);

    const disabledCategories = localRules.disabledCategories || [];
    const enabledSalaryTeams = localRules.enabledSalaryTeams || ['sale', 'reception', 'photo', 'makeup', 'editor'];

    // Check if a team should show rank pills based on TeamManager titleConfig for the current personnel group
    const isRankedForTeamAndGroup = (teamId: string, forFreelancer: boolean = false): boolean => {
        if (staffRanks.length === 0) return false;
        const team = teams.find(t => t.id === teamId || t.name.toLowerCase() === teamId.toLowerCase());
        if (!team) return false;
        const titleKey = forFreelancer ? 'Freelancer' : (user?.title === 'Học viên' ? 'Học viên' : 'Nhân viên');
        const titleConfig = team.titleConfigs?.[titleKey];
        const modes = titleConfig ? titleConfig.salaryModes : (team.salaryModes || []);
        return modes.includes('product_ranked');
    };

    const toggleCategory = (cat: string) => {
        if (!canEdit) return;
        setLocalRules(prev => {
            const current = prev.disabledCategories || [];
            const newDisabled = current.includes(cat)
                ? current.filter(c => c !== cat)
                : [...current, cat];
            return { ...prev, disabledCategories: newDisabled };
        });
    };

    const toggleSalaryTeam = (teamId: string) => {
        if (!canEdit) return;
        setLocalRules(prev => {
            const current = prev.enabledSalaryTeams || ['sale', 'reception', 'photo', 'makeup'];
            const newEnabled = current.includes(teamId)
                ? current.filter(t => t !== teamId)
                : [...current, teamId];
            return { ...prev, enabledSalaryTeams: newEnabled };
        });
    };

    const [showConfigSettings, setShowConfigSettings] = useState(false);

    const renderConfigurationSettings = () => (
        <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
            <div
                className="p-3 bg-gray-50 border-b border-gray-200 flex justify-between items-center cursor-pointer hover:bg-gray-100"
                onClick={() => setShowConfigSettings(!showConfigSettings)}
            >
                <h4 className="font-bold text-gray-700 dark:text-gray-300 text-sm flex items-center gap-2">
                    <SparklesIcon className="h-4 w-4 text-purple-600" /> Cài đặt hiển thị (Teams & Categories)
                </h4>
                <div className="text-xs text-gray-400">{showConfigSettings ? 'Thu gọn' : 'Mở rộng'}</div>
            </div>

            {showConfigSettings && (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 1. VISIBLE CATEGORIES */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase block">Gói dịch vụ kinh doanh</label>
                        <div className="flex flex-wrap gap-2">
                            {allCategories.map(cat => (
                                <button
                                    key={cat}
                                    disabled={!canEdit}
                                    onClick={() => toggleCategory(cat)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${!disabledCategories.includes(cat)
                                        ? 'bg-blue-100 text-blue-700 border-blue-200'
                                        : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100 line-through'
                                        }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 2. ENABLED TEAMS */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase block">Team tham gia tính lương</label>
                        <div className="flex flex-wrap gap-2">
                            {teams.map(t => (
                                <button
                                    key={t.id}
                                    disabled={!canEdit}
                                    onClick={() => toggleSalaryTeam(t.id)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${enabledSalaryTeams.includes(t.id)
                                        ? 'bg-green-100 text-green-700 border-green-200'
                                        : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100'
                                        }`}
                                >
                                    {TEAM_TRANSLATIONS[t.name] || t.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const handleFieldChange = (path: string, value: any) => {
        if (!canEdit) return; // Guard
        const keys = path.split('.');
        setLocalRules(prev => {
            const newRules = JSON.parse(JSON.stringify(prev));
            let current = newRules;
            for (let i = 0; i < keys.length - 1; i++) {
                if (current[keys[i]] === undefined) {
                    current[keys[i]] = {};
                }
                current = current[keys[i]];
            }
            current[keys[keys.length - 1]] = value;
            return newRules;
        });
    };

    const handleUpdatePenalty = (groupKey: string, ruleIndex: number, amount: number) => {
        if (!canEdit) return;
        setLocalRules(prev => {
            const newPenalties = { ...prev.penalties };
            if (newPenalties[groupKey] && newPenalties[groupKey][ruleIndex]) {
                newPenalties[groupKey][ruleIndex].amount = amount;
            }
            return { ...prev, penalties: newPenalties };
        });
    };

    // ... (KPI Handlers - Guarded by canEdit) ...
    const handleAddSaleKPI = () => { if (canEdit) setLocalRules(prev => ({ ...prev, bonuses: { ...prev.bonuses, kpi: { ...prev.bonuses.kpi, sale: [...prev.bonuses.kpi.sale, { threshold: 0, amount: 0 }] } } })); };
    const handleUpdateSaleKPI = (index: number, field: keyof KPITier, value: number) => { if (canEdit) setLocalRules(prev => { const newSaleKPI = [...prev.bonuses.kpi.sale]; newSaleKPI[index] = { ...newSaleKPI[index], [field]: value }; return { ...prev, bonuses: { ...prev.bonuses, kpi: { ...prev.bonuses.kpi, sale: newSaleKPI } } }; }); };
    const handleRemoveSaleKPI = (index: number) => { if (canEdit) setLocalRules(prev => { const newSaleKPI = prev.bonuses.kpi.sale.filter((_, i) => i !== index); return { ...prev, bonuses: { ...prev.bonuses, kpi: { ...prev.bonuses.kpi, sale: newSaleKPI } } }; }); };
    const handleAddFreelancerKPI = () => { if (canEdit) setLocalRules(prev => ({ ...prev, freelancer: { ...prev.freelancer, kpi: [...(prev.freelancer?.kpi || []), { threshold: 0, amount: 0 }] } })); };
    const handleUpdateFreelancerKPI = (index: number, field: keyof KPITier, value: number) => { if (canEdit) setLocalRules(prev => { const newKPI = [...(prev.freelancer?.kpi || [])]; newKPI[index] = { ...newKPI[index], [field]: value }; return { ...prev, freelancer: { ...prev.freelancer, kpi: newKPI } }; }); };
    const handleRemoveFreelancerKPI = (index: number) => { if (canEdit) setLocalRules(prev => { const newKPI = (prev.freelancer?.kpi || []).filter((_, i) => i !== index); return { ...prev, freelancer: { ...prev.freelancer, kpi: newKPI } }; }); };

    const handleSave = () => {
        if (!canEdit) return;
        const todayStr = getVietnamDateString();
        setRules(localRules);
        const existingIndex = history.findIndex(v => v.effectiveDate === todayStr);
        if (existingIndex > -1) {
            const newHistory = [...history];
            newHistory[existingIndex].rules = localRules;
            setHistory(newHistory);
        } else {
            setHistory(prev => [{ effectiveDate: todayStr, rules: localRules }, ...prev].sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime()));
        }
        alert('Cấu trúc lương đã được cập nhật! (Phiên bản mới áp dụng từ hôm nay)');
    };

    const hasChanges = JSON.stringify(localRules) !== JSON.stringify(rules);

    const findRuleIndex = (array: any[], category: ComboCategory): number => { if (!array) return -1; return array.findIndex(rule => rule.category === category); };

    // Add conditional read-only class
    const inputClass = `block w-full rounded-md border-app bg-white dark:bg-gray-700 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary font-mono ${!canEdit ? 'bg-gray-100 cursor-not-allowed opacity-80' : ''}`;
    const labelClass = "block text-xs font-bold text-app-secondary mb-1";

    // --- HELPER TO UPDATE TEAM CONFIG ---
    const handleTeamConfigChange = (teamId: string, type: 'percent' | 'product', value: string, checked: boolean) => {
        if (!canEdit) return;
        setTeams(prevTeams => prevTeams.map(t => {
            if (t.id === teamId) {
                const config = t.config || {};
                let newList: string[] = [];
                if (type === 'percent') {
                    const current = config.percentBasis || [];
                    newList = checked ? [...current, value] : current.filter((v: string) => v !== value);
                    return { ...t, config: { ...config, percentBasis: newList as any } };
                } else {
                    const current = config.productUnit || [];
                    newList = checked ? [...current, value] : current.filter((v: string) => v !== value);
                    return { ...t, config: { ...config, productUnit: newList as any } };
                }
            }
            return t;
        }));
    };

    // --- HELPER TO GET RULES FOR ANY TEAM ---
    // --- HELPER TO GET RULES FOR ANY TEAM ---
    const getTeamRules = (teamId: string, ruleType: 'percent' | 'product', isFreelancer: boolean = false) => {
        if (isFreelancer) {
            const fl = localRules.freelancer || {};
            if (ruleType === 'percent') {
                if (teamId === 'reception') return fl.reception || [];
                return fl.customTeams?.[teamId] || [];
            } else {
                if (teamId === 'photo') return fl.photo || {};
                if (teamId === 'makeup') return fl.makeup || {};
                return fl.customTeams?.[teamId] || {};
            }
        }
        // Official
        if (ruleType === 'percent') {
            if (teamId === 'sale') return localRules.sale;
            if (teamId === 'reception') return localRules.reception;
            return localRules.customTeams?.[teamId] || [];
        } else {
            if (teamId === 'photo') return localRules.photo;
            if (teamId === 'makeup') return localRules.makeup;
            return localRules.customTeams?.[teamId] || {};
        }
    };

    // --- GENERIC RENDER FOR PERCENTAGE BASED TEAMS ---
    // --- GENERIC RENDER FOR PERCENTAGE BASED TEAMS ---
    const renderPercentConfig = (teamId: string, isFreelancer: boolean = false) => {
        let data: any[] = getTeamRules(teamId, 'percent', isFreelancer);
        // Ensure data is array
        if (!Array.isArray(data)) data = [];

        let basePath = '';
        if (isFreelancer) {
            basePath = teamId === 'reception' ? 'freelancer.reception' : `freelancer.customTeams.${teamId}`;
        } else {
            basePath = teamId === 'sale' ? 'sale' : (teamId === 'reception' ? 'reception' : `customTeams.${teamId}`);
        }

        const currentTeamConfig = teams.find(t => t.id === teamId)?.config || {};
        const percentBasis = currentTeamConfig.percentBasis || [];

        // Determine current mode (percent vs amount) based on first rule or default
        // If data is empty, default to percent
        const currentMode = data.length > 0 ? (data[0].type || 'percent') : 'percent';

        const handleModeChange = (newMode: 'percent' | 'amount') => {
            if (!canEdit) return;
            // We need to update ALL rules for this team to the new mode
            // We also need to ensure all categories exist in the data array

            // 1. Get all categories (to ensure coverage)
            const categoriesToCover = allCategories;

            setLocalRules(prev => {
                const newRules = JSON.parse(JSON.stringify(prev));
                let targetArray: any[] = [];

                // Navigate to target array
                if (isFreelancer) {
                    if (teamId === 'reception') targetArray = newRules.freelancer.reception || [];
                    else {
                        if (!newRules.freelancer.customTeams) newRules.freelancer.customTeams = {};
                        targetArray = newRules.freelancer.customTeams[teamId] || [];
                    }
                } else {
                    if (teamId === 'sale') targetArray = newRules.sale;
                    else if (teamId === 'reception') targetArray = newRules.reception;
                    else {
                        if (!newRules.customTeams) newRules.customTeams = {};
                        targetArray = newRules.customTeams[teamId] || [];
                    }
                }

                // Rebuild target array with new mode
                const rebuiltArray = categoriesToCover.map(cat => {
                    const existing = targetArray.find((r: any) => r.category === cat);
                    return {
                        category: cat,
                        type: newMode, // FORCE NEW MODE
                        value: existing ? existing.value : 0,
                        paymentPhase: existing ? existing.paymentPhase : 'after_deposit',
                        phases: existing ? existing.phases : []
                    };
                });

                // Assign back
                if (isFreelancer) {
                    if (teamId === 'reception') newRules.freelancer.reception = rebuiltArray;
                    else newRules.freelancer.customTeams[teamId] = rebuiltArray;
                } else {
                    if (teamId === 'sale') newRules.sale = rebuiltArray;
                    else if (teamId === 'reception') newRules.reception = rebuiltArray;
                    else newRules.customTeams[teamId] = rebuiltArray;
                }

                return newRules;
            });
        };

        return (
            <div className="space-y-8 animate-fade-in">
                {/* SALARY MODE TOGGLE */}
                {!isFreelancer && (
                    <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 shadow-sm">
                        <div>
                            <h4 className="font-bold text-gray-700 dark:text-gray-300 text-sm uppercase">Hình thức trả lương</h4>
                            <p className="text-xs text-gray-500">Chọn cách tính thù lao cho team này</p>
                        </div>
                        <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg">
                            <button
                                disabled={!canEdit}
                                onClick={() => handleModeChange('percent')}
                                className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${currentMode === 'percent' ? 'bg-white shadow text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                % Doanh thu
                            </button>
                            <button
                                disabled={!canEdit}
                                onClick={() => handleModeChange('amount')}
                                className={`px-4 py-2 rounded-md text-xs font-bold transition-all ${currentMode === 'amount' ? 'bg-white shadow text-green-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Cố định (VNĐ)
                            </button>
                        </div>
                    </div>
                )}

                {/* CONFIGURATION BLOCK FOR TEAM (Only show if Percent Mode) */}
                {!isFreelancer && currentMode === 'percent' && (
                    <div className="bg-indigo-50 dark:bg-indigo-900/10 p-4 rounded-lg border border-indigo-100 dark:border-indigo-800 mb-4">
                        <h5 className="text-xs font-bold text-indigo-800 dark:text-indigo-300 mb-2 uppercase flex items-center gap-2">
                            <SparklesIcon className="h-4 w-4" /> Cấu hình tính % Hoa hồng
                        </h5>
                        <p className="text-xs text-indigo-600 mb-3">Nguồn doanh thu được dùng để tính hoa hồng cho team này:</p>
                        <div className="flex flex-wrap gap-2">
                            {[{ key: 'total_contract', label: 'Tổng Giá trị Hợp đồng' }, { key: 'combo_price', label: 'Giá Gói chụp (Combo)' }, { key: 'incurred_costume', label: 'Phát sinh Trang phục' }, { key: 'incurred_print', label: 'Phát sinh Ảnh in' }].map(item => (
                                percentBasis.includes(item.key) ? (
                                    <span key={item.key} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-100 text-indigo-800 rounded-full text-xs font-bold">
                                        <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
                                        {item.label}
                                    </span>
                                ) : null
                            ))}
                            {percentBasis.length === 0 && <span className="text-xs text-gray-400 italic">Chưa chọn nguồn tính</span>}
                        </div>
                    </div>
                )}

                {/* RANK PILLS */}
                {isRankedForTeamAndGroup(activeTeamTab, isFreelancer) && staffRanks.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 shadow-sm">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Cấp bậc nhân viên</p>
                        <div className="flex flex-wrap gap-1.5">
                            <button
                                onClick={() => setSelectedRankId(null)}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${selectedRankId === null
                                    ? 'bg-gray-800 text-white border-gray-800 shadow-sm'
                                    : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                                    }`}
                            >
                                Mặc định
                            </button>
                            {staffRanks.map((rank: StaffRankConfig) => (
                                <button
                                    key={rank.id}
                                    onClick={() => setSelectedRankId(rank.id)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${selectedRankId === rank.id
                                        ? 'text-white shadow-sm'
                                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                                        }`}
                                    style={selectedRankId === rank.id ? { backgroundColor: rank.color || '#3B82F6', borderColor: rank.color || '#3B82F6' } : {}}
                                >
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: rank.color || '#3B82F6' }} />
                                    {rank.name}
                                </button>
                            ))}
                        </div>
                        {/* Rank override display for selected rank */}
                        {selectedRankId && (() => {
                            const ov = rankOverrides[selectedRankId];
                            const teamOvKey = teamId as 'sale' | 'reception';
                            const rankData = ov?.[teamOvKey];
                            const rankName = staffRanks.find((r: StaffRankConfig) => r.id === selectedRankId)?.name || '';
                            // Photo/Makeup overrides are objects (Record), not arrays — skip here (handled in renderProductConfig)
                            if (!Array.isArray(rankData) || rankData.length === 0) return (
                                <p className="mt-3 text-xs text-gray-400 italic">Bậc "{rankName}" chưa có cấu hình riêng — sẽ dùng mức mặc định.</p>
                            );
                            return (
                                <div className="mt-3 border border-indigo-200 rounded-lg overflow-hidden">
                                    <div className="bg-indigo-50 px-3 py-2 text-[11px] font-bold text-indigo-700 border-b border-indigo-200">
                                        Mức lương riêng — {rankName}
                                    </div>
                                    {rankData.filter((r: any) => !disabledCategories.includes(r.category)).map((rule: any, idx: number) => (
                                        <div key={idx} className="grid grid-cols-3 px-3 py-2 text-xs border-b border-indigo-50 last:border-0 bg-white">
                                            <div className="font-medium text-gray-700">{rule.category}</div>
                                            <div className="text-center font-bold text-indigo-600">
                                                {rule.percentRules?.[0]?.percent != null
                                                    ? `${rule.percentRules[0].percent}%`
                                                    : rule.value != null ? (rule.type === 'percent' ? `${rule.value}%` : `${(rule.value || 0).toLocaleString('vi-VN')}đ`) : '—'}
                                            </div>
                                            <div className="text-right text-gray-400">
                                                {rule.paymentPhase || '—'}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })()}
                    </div>
                )}

                {/* FIXED AMOUNT NOTICE */}
                {currentMode === 'amount' && (
                    <div className="bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 p-4 rounded-r-lg shadow-sm">
                        <h4 className="font-bold text-green-800 dark:text-green-300 flex items-center gap-2 mb-1 text-sm uppercase">
                            <BanknotesIcon className="h-5 w-5" /> Chế độ Lương Cố định (Theo Gói)
                        </h4>
                        <p className="text-xs text-green-700 dark:text-green-200">
                            Số tiền lương thực nhận sẽ được <strong>cấu hình chi tiết trong từng Gói Combo</strong>.
                            <br />Tại đây, bạn chỉ cần cấu hình <strong>Tỷ lệ chi trả theo đợt thanh toán</strong>.
                        </p>
                    </div>
                )}

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-app overflow-hidden">
                    <div className="p-3 bg-gray-100 dark:bg-gray-700 border-b border-app text-xs font-bold uppercase text-gray-500 flex justify-between items-center">
                        <span>Cấu hình Lương {currentMode === 'percent' ? '% theo Doanh thu' : 'Cố định'} ({TEAM_TRANSLATIONS[teams.find(t => t.id === teamId)?.name || ''] || teams.find(t => t.id === teamId)?.name})</span>
                        {currentMode === 'amount' && <span className="text-green-600 italic">Đang dùng chế độ Lương Cố định</span>}
                    </div>
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                            <tr>
                                <th className="px-4 py-3">Loại Gói / Dịch vụ</th>
                                <th className="px-4 py-3 w-40 text-right">{currentMode === 'percent' ? 'Tỷ lệ (%)' : 'Giá trị (VNĐ)'}</th>
                                <th className="px-4 py-3 w-64">Thời điểm nhận lương</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {allCategories.filter(c => !disabledCategories.includes(c)).map((category, idx) => {
                                const rule = data.find((r: any) => r.category === category) || { category, value: 0, paymentPhase: 'after_deposit', type: currentMode };
                                const ruleIndex = data.findIndex((r: any) => r.category === category);
                                const updatePath = ruleIndex >= 0 ? `${basePath}.${ruleIndex}` : null;
                                const isMultiPhase = rule.paymentPhase === 'custom' && rule.phases && rule.phases.length > 0;
                                const phaseLabel = PAYMENT_PHASE_OPTIONS.find(o => o.value === rule.paymentPhase)?.label || rule.paymentPhase;

                                return (
                                    <tr key={category} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="px-4 py-2 font-medium text-app-primary">{category}</td>
                                        <td className="px-4 py-2">
                                            <div className="flex items-center gap-1 justify-end">
                                                {updatePath ? (
                                                    currentMode === 'percent' ? (
                                                        <>
                                                            <span className="font-bold text-blue-600 text-base">{rule.value || 0}</span>
                                                            <span className="text-gray-500 font-bold">%</span>
                                                        </>
                                                    ) : (
                                                        <span className="text-gray-400 text-xs italic bg-gray-100 px-2 py-1 rounded">Cấu hình trong Gói Combo</span>
                                                    )
                                                ) : <span className="text-gray-400 text-xs">Chưa cấu hình</span>}
                                            </div>
                                        </td>
                                        <td className="px-4 py-2">
                                            {updatePath ? (
                                                <div className="space-y-1">
                                                    {isMultiPhase ? (
                                                        <div className="space-y-1">
                                                            {(rule.phases || []).map((phase: any, pIdx: number) => {
                                                                const pLabel = PAYMENT_PHASE_OPTIONS.find(o => o.value === phase.phase)?.label || phase.phase;
                                                                return (
                                                                    <div key={pIdx} className="flex items-center gap-1.5">
                                                                        <div className="w-5 h-5 flex items-center justify-center bg-green-100 text-green-700 rounded-full text-[10px] font-bold flex-shrink-0">{pIdx + 1}</div>
                                                                        <span className="text-xs text-gray-600">{pLabel}</span>
                                                                        <span className="text-xs font-bold text-gray-800 ml-auto">{phase.value}%</span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-gray-600">{phaseLabel}</span>
                                                    )}
                                                </div>
                                            ) : null}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {currentMode === 'percent' && <p className="text-xs text-app-secondary italic mt-2">* Tỷ lệ % được tính trên giá niêm yết của gói chụp.</p>}

                {/* Special Case for Reception Upsell */}
                {teamId === 'reception' && (
                    <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-200 dark:border-orange-800">
                        <h4 className="font-bold text-orange-800 dark:text-orange-300 mb-3 text-sm flex items-center gap-2 uppercase">
                            <StarIcon className="h-5 w-5" /> Hoa hồng Upsell (Bán thêm)
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-app-secondary mb-1">Upsell Trang phục</label>
                                <div className="flex items-center gap-1">
                                    <span className="font-bold text-blue-600 text-base">{localRules.upsell?.extraRental?.reception || 8}</span>
                                    <span className="text-gray-500 font-bold">%</span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-app-secondary mb-1">Upsell Ảnh in</label>
                                <div className="flex items-center gap-1">
                                    <span className="font-bold text-blue-600 text-base">{localRules.upsell?.printProduct?.reception || 3}</span>
                                    <span className="text-gray-500 font-bold">%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const renderProductConfig = (teamId: string, isFreelancer: boolean = false) => {
        // 1. LEGACY MAKEUP (Has own structure)
        if (teamId === 'makeup') return renderMakeupConfig(isFreelancer ? 'freelancer.' : (teamId === 'makeup' ? '' : `customTeams.${teamId}.`));

        // 2. LEGACY PHOTO (Specific Fields)
        if (teamId === 'photo') {
            const data = isFreelancer ? (localRules.freelancer?.photo as any) : (localRules.photo as any);
            const dataPath = isFreelancer ? 'freelancer.photo' : 'photo';
            return (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 rounded-r-lg shadow-sm">
                        <h4 className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-2 mb-1 text-sm uppercase">
                            <CameraIcon className="h-5 w-5" /> Thù lao Photo (Chính thức)
                        </h4>
                        <p className="text-xs text-blue-700 dark:text-blue-200">
                            Lương chụp Studio tính theo Concept. Chụp tiệc tính theo Buổi/Ngày. Lương sửa ảnh tính theo số lượng tấm.
                        </p>
                    </div>

                    {/* RANK PILLS for Photo */}
                    {isRankedForTeamAndGroup('photo', isFreelancer) && (
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 shadow-sm">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">C&#7845;p b&#7853;c nh&#226;n vi&#234;n</p>
                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    onClick={() => setSelectedRankId(null)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${selectedRankId === null
                                        ? 'bg-gray-800 text-white border-gray-800 shadow-sm'
                                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                                        }`}
                                >
                                    M&#7863;c &#273;&#7883;nh
                                </button>
                                {staffRanks.map((rank: StaffRankConfig) => (
                                    <button
                                        key={rank.id}
                                        onClick={() => setSelectedRankId(rank.id)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${selectedRankId === rank.id
                                            ? 'text-white shadow-sm'
                                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                                            }`}
                                        style={selectedRankId === rank.id ? { backgroundColor: rank.color || '#3B82F6', borderColor: rank.color || '#3B82F6' } : {}}
                                    >
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: rank.color || '#3B82F6' }} />
                                        {rank.name}
                                    </button>
                                ))}
                            </div>
                            {/* Rank override display for Photo */}
                            {selectedRankId && (() => {
                                const ov = rankOverrides[selectedRankId];
                                const rankPhotoOv = ov?.photo || {};
                                const rankName = staffRanks.find((r: StaffRankConfig) => r.id === selectedRankId)?.name || '';
                                if (Object.keys(rankPhotoOv).length === 0) return (
                                    <p className="mt-3 text-xs text-gray-400 italic">B&#7853;c "{rankName}" ch&#432;a c&#243; c&#7845;u h&#236;nh ri&#234;ng &#8212; s&#7869; d&#249;ng m&#7913;c m&#7863;c &#273;&#7883;nh.</p>
                                );
                                return null; // Overrides will be merged into the table below
                            })()}
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-6">
                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-app overflow-hidden shadow-sm">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-100 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                                    <tr>
                                        <th className="px-4 py-3">Loại Gói</th>
                                        <th className="px-4 py-3 text-right">Lương/Concept (Studio)</th>
                                        <th className="px-4 py-3 text-right">Lương/Ảnh (Hậu kỳ)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-app">
                                    {Object.entries(data || {}).map(([category, rule]: [string, any]) => {
                                        if (!rule) return null;

                                        // Merge rank overrides into the table when a rank is selected
                                        const rankOv = selectedRankId ? (rankOverrides[selectedRankId]?.photo as any)?.[category] : null;
                                        const effectiveRule = rankOv ? { ...rule, ...rankOv } : rule;
                                        const hasRankOverride = !!rankOv;

                                        const perPhotoVal = typeof effectiveRule.perPhoto === 'number' ? effectiveRule.perPhoto : effectiveRule.perPhoto?.baseRate || 0;

                                        return (
                                            <tr key={category} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 ${hasRankOverride ? 'bg-blue-50/50' : ''}`}>
                                                <td className="px-4 py-3 font-bold text-app-primary text-xs uppercase">{category}</td>
                                                <td className="px-4 py-3">
                                                    <div className={`flex justify-end font-bold ${hasRankOverride ? 'text-orange-600' : 'text-blue-600 dark:text-blue-400'}`}>
                                                        {(effectiveRule.perConcept || 0).toLocaleString('vi-VN')}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className={`flex justify-end font-mono ${hasRankOverride ? 'text-orange-600' : ''}`}>
                                                        {perPhotoVal.toLocaleString('vi-VN')}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {/* More Photo Specifics could go here... but truncated for brevity to focus on dynamic */}
                    </div>
                </div>
            );
        }

        // 3. EDITOR / HẬU KỲ (Dedicated config separate from Photo)
        if (teamId === 'editor') {
            // Hậu kỳ salary is based on perPhoto rate from Photo config
            const photoData = isFreelancer ? (localRules.freelancer?.photo as any) : (localRules.photo as any);
            const dataPath = isFreelancer ? 'freelancer.photo' : 'photo';

            // Check editor payment type for each category
            const getEditorPaymentType = (category: string) => {
                return photoData?.[category]?.editorPaymentType || 'per_photo';
            };

            return (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-violet-50 dark:bg-violet-900/20 border-l-4 border-violet-500 p-4 rounded-r-lg shadow-sm">
                        <h4 className="font-bold text-violet-800 dark:text-violet-300 flex items-center gap-2 mb-1 text-sm uppercase">
                            <SparklesIcon className="h-5 w-5" /> Thù lao Hậu kỳ (Chỉnh sửa ảnh)
                        </h4>
                        <p className="text-xs text-violet-700 dark:text-violet-200">
                            Lương hậu kỳ tính theo <strong>số lượng ảnh đã chỉnh sửa</strong> hoặc <strong>cố định theo gói</strong>. Giá trị thay đổi theo cấp bậc nhân viên.
                        </p>
                    </div>

                    {/* RANK PILLS for Editor - uses same Photo rank overrides */}
                    {isRankedForTeamAndGroup('photo', isFreelancer) && (
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 shadow-sm">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Cấp bậc nhân viên</p>
                            <div className="flex flex-wrap gap-1.5">
                                <button
                                    onClick={() => setSelectedRankId(null)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${selectedRankId === null
                                        ? 'bg-gray-800 text-white border-gray-800 shadow-sm'
                                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                                        }`}
                                >
                                    Mặc định
                                </button>
                                {staffRanks.map((rank: StaffRankConfig) => (
                                    <button
                                        key={rank.id}
                                        onClick={() => setSelectedRankId(rank.id)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${selectedRankId === rank.id
                                            ? 'text-white shadow-sm'
                                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                                            }`}
                                        style={selectedRankId === rank.id ? { backgroundColor: rank.color || '#3B82F6', borderColor: rank.color || '#3B82F6' } : {}}
                                    >
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: rank.color || '#3B82F6' }} />
                                        {rank.name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="bg-white dark:bg-gray-800 rounded-lg border border-app overflow-hidden shadow-sm">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-100 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                                <tr>
                                    <th className="px-4 py-3">Loại Gói</th>
                                    <th className="px-4 py-3 text-center">Hình thức</th>
                                    <th className="px-4 py-3 text-right">Lương (VNĐ)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app">
                                {Object.entries(photoData || {}).map(([category, rule]: [string, any]) => {
                                    if (!rule) return null;

                                    // Merge rank overrides from Photo config for perPhoto values
                                    const rankOv = selectedRankId ? (rankOverrides[selectedRankId]?.photo as any)?.[category] : null;
                                    const effectiveRule = rankOv ? { ...rule, ...rankOv } : rule;
                                    const hasRankOverride = !!rankOv;

                                    const paymentType = effectiveRule.editorPaymentType || 'per_photo';
                                    const perPhotoVal = typeof effectiveRule.perPhoto === 'number' ? effectiveRule.perPhoto : effectiveRule.perPhoto?.baseRate || 0;
                                    const fixedVal = effectiveRule.editorFixedAmount || 0;

                                    return (
                                        <tr key={category} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 ${hasRankOverride ? 'bg-violet-50/50' : ''}`}>
                                            <td className="px-4 py-3 font-bold text-app-primary text-xs uppercase">{category}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${paymentType === 'fixed' ? 'bg-amber-100 text-amber-700' : 'bg-violet-100 text-violet-700'}`}>
                                                    {paymentType === 'fixed' ? '💰 Cố định' : '📸 Theo ảnh'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-2">
                                                    {paymentType === 'fixed' ? (
                                                        <>
                                                            <CurrencyInput
                                                                disabled={!canEdit}
                                                                value={String(fixedVal)}
                                                                onChange={val => {
                                                                    handleFieldChange(`${dataPath}.${category}.editorFixedAmount`, Number(val));
                                                                }}
                                                                className="w-32 text-right p-1.5 border rounded font-bold text-amber-600"
                                                                minimal
                                                            />
                                                            <span className="text-xs text-gray-400">đ/gói</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            {hasRankOverride ? (
                                                                <span className="font-bold text-orange-600">{perPhotoVal.toLocaleString('vi-VN')}</span>
                                                            ) : (
                                                                <CurrencyInput
                                                                    disabled={!canEdit}
                                                                    value={String(perPhotoVal)}
                                                                    onChange={val => {
                                                                        const newVal = Number(val);
                                                                        if (typeof rule.perPhoto === 'object') {
                                                                            handleFieldChange(`${dataPath}.${category}.perPhoto.baseRate`, newVal);
                                                                        } else {
                                                                            handleFieldChange(`${dataPath}.${category}.perPhoto`, newVal);
                                                                        }
                                                                    }}
                                                                    className="w-32 text-right p-1.5 border rounded font-bold text-violet-600"
                                                                    minimal
                                                                />
                                                            )}
                                                            <span className="text-xs text-gray-400">đ/ảnh</span>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="bg-violet-50 dark:bg-violet-900/20 p-4 rounded-lg border border-violet-200 dark:border-violet-800">
                        <h5 className="text-xs font-bold uppercase text-violet-800 dark:text-violet-300 mb-2 flex items-center gap-2">
                            <ClockIcon className="h-4 w-4" />
                            Thời Điểm Nhận Lương
                        </h5>
                        <ul className="text-xs text-violet-700 dark:text-violet-200 space-y-1.5 list-disc list-inside">
                            <li>Lương hậu kỳ được thanh toán khi <strong>hoàn thành chỉnh sửa</strong> và bàn giao ảnh.</li>
                            <li>Số lượng ảnh thực tế được ghi nhận từ <strong>tiến trình bàn giao sản phẩm</strong>.</li>
                            <li>Hình thức cố định: thanh toán khi <strong>bàn giao sản phẩm hoàn tất</strong>.</li>
                        </ul>
                    </div>
                </div>
            );
        }

        // 4. GENERIC PRODUCT CONFIG (New Teams)
        // 4. GENERIC PRODUCT CONFIG (New Teams)
        const rules = getTeamRules(teamId, 'product', isFreelancer);
        const basePath = isFreelancer ? `freelancer.customTeams.${teamId}` : `customTeams.${teamId}`;

        const currentTeamConfig = teams.find(t => t.id === teamId)?.config || {};
        const productUnit = currentTeamConfig.productUnit || [];

        return (
            <div className="space-y-6 animate-fade-in">
                <div className="bg-indigo-50 dark:bg-indigo-900/20 border-l-4 border-indigo-500 p-4 rounded-r-lg shadow-sm">
                    <h4 className="font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-2 mb-1 text-sm uppercase">
                        <BanknotesIcon className="h-5 w-5" /> Lương Sản phẩm ({teams.find(t => t.id === teamId)?.name})
                    </h4>
                    <p className="text-xs text-indigo-700 dark:text-indigo-200">
                        Cấu hình đơn giá lương cho từng hạng mục công việc.
                    </p>
                </div>

                {/* CONFIGURATION BLOCK FOR PRODUCT TEAM */}
                {!isFreelancer && (
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 shadow-sm">
                        <h5 className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-3 uppercase border-b pb-2">Phương thức tính thù lao:</h5>
                        <div className="flex flex-wrap gap-4">
                            <label className="flex items-center space-x-2">
                                <input type="checkbox" disabled={!canEdit}
                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                    checked={productUnit.includes('concept')}
                                    onChange={e => handleTeamConfigChange(teamId, 'product', 'concept', e.target.checked)}
                                />
                                <span className="text-sm font-medium">Theo Concept (Studio)</span>
                            </label>
                            <label className="flex items-center space-x-2">
                                <input type="checkbox" disabled={!canEdit}
                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                    checked={productUnit.includes('edited_photo')}
                                    onChange={e => handleTeamConfigChange(teamId, 'product', 'edited_photo', e.target.checked)}
                                />
                                <span className="text-sm font-medium">Theo Số lượng ảnh (Hậu kỳ)</span>
                            </label>
                            <label className="flex items-center space-x-2">
                                <input type="checkbox" disabled={!canEdit}
                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                    checked={productUnit.includes('shoot_day')}
                                    onChange={e => handleTeamConfigChange(teamId, 'product', 'shoot_day', e.target.checked)}
                                />
                                <span className="text-sm font-medium">Theo Buổi/Ngày chụp</span>
                            </label>
                        </div>
                    </div>
                )}

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-app overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                            <tr>
                                <th className="px-4 py-3">Hạng mục</th>
                                <th className="px-4 py-3 text-right">Đơn giá (VNĐ)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {['Cưới Studio', 'Baby', 'Gia đình', 'Phóng sự', 'Quay phim'].map((cat) => {
                                // Default structure for custom team product: { [Category]: price }
                                const price = rules[cat] || 0;
                                return (
                                    <tr key={cat}>
                                        <td className="px-4 py-3 font-medium">{cat}</td>
                                        <td className="px-4 py-3">
                                            <CurrencyInput
                                                disabled={!canEdit}
                                                value={String(price)}
                                                onChange={val => handleFieldChange(`customTeams.${teamId}.${cat}`, Number(val))}
                                                className="w-full text-right p-1 border rounded"
                                            />
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        )
    };

    const renderMakeupConfig = (parentPath: string = '') => {
        const isFreelancerPath = parentPath.includes('freelancer');
        const dataPath = isFreelancerPath ? 'freelancer.makeup' : 'makeup';
        const data = isFreelancerPath ? (localRules.freelancer.makeup as any) : (localRules.makeup as any);
        const makeupSingleServices = singleServices.filter(s => s.category === 'Makeup');

        return (
            <div className="space-y-6 animate-fade-in">
                <div className="bg-rose-50 dark:bg-rose-900/20 border-l-4 border-rose-500 p-4 rounded-r-lg shadow-sm">
                    <h4 className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-2 mb-1 text-sm uppercase">
                        <SparklesIcon className="h-5 w-5" /> Quy chế team Makeup {isFreelancerPath ? '(Freelancer)' : '(Chính thức)'}
                    </h4>
                    <p className="text-xs text-rose-700 dark:text-rose-200">
                        Lương Makeup được tính theo số Layout thực hiện.
                    </p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-app overflow-hidden shadow-sm">
                    <div className="p-2 bg-gray-50 border-b border-app font-bold text-xs uppercase text-gray-500">Lương theo Gói Combo</div>
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                            <tr>
                                <th className="px-4 py-3">Loại Gói</th>
                                <th className="px-4 py-3 text-right">Layout 1 (Gốc)</th>
                                <th className="px-4 py-3 text-right">Layout 2+ (Đổi)</th>
                                <th className="px-4 py-3 text-right">Tiệc (Hỏi/Cưới)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {Object.entries(data || {}).map(([category, rule]: [string, any]) => {
                                if (!rule) return null;
                                return (
                                    <React.Fragment key={category}>
                                        <tr className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                            <td className="px-4 py-3 font-bold text-app-primary text-xs uppercase">{category}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end text-rose-600 dark:text-rose-400 font-bold">{(rule.studio?.firstConcept || 0).toLocaleString('vi-VN')}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end font-mono">{(rule.studio?.nextConcept || 0).toLocaleString('vi-VN')}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end font-mono text-purple-600 dark:text-purple-400 font-bold">{rule.eventDay ? (rule.eventDay.base || 0).toLocaleString('vi-VN') : '--'}</div>
                                            </td>
                                        </tr>
                                        {category === 'Gia đình' && (rule.studio?.childFirstConcept || rule.studio?.childNextConcept) ? (
                                            <tr className="bg-pink-50/50 dark:bg-pink-900/10">
                                                <td className="px-4 py-2 text-xs text-pink-600 dark:text-pink-400 italic pl-8">↳ 👧 Con gái nhỏ</td>
                                                <td className="px-4 py-2">
                                                    <div className="flex justify-end text-pink-600 dark:text-pink-400 font-bold text-sm">{(rule.studio?.childFirstConcept || 0).toLocaleString('vi-VN')}</div>
                                                </td>
                                                <td className="px-4 py-2">
                                                    <div className="flex justify-end font-mono text-pink-500 text-sm">{(rule.studio?.childNextConcept || 0).toLocaleString('vi-VN')}</div>
                                                </td>
                                                <td className="px-4 py-2"><div className="flex justify-end text-gray-400">--</div></td>
                                            </tr>
                                        ) : null}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-app overflow-hidden shadow-sm">
                    <div className="p-3 bg-purple-50 border-b border-purple-200 font-bold text-xs uppercase text-purple-700 flex justify-between items-center">
                        <span>Cấu hình Lương Dịch vụ lẻ (Makeup Mẹ / Người nhà)</span>
                        <span className="text-[10px] font-normal italic bg-white px-2 py-0.5 rounded border">Đồng bộ từ Bảng giá</span>
                    </div>
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700 text-[10px] uppercase text-gray-500 font-bold">
                            <tr>
                                <th className="px-4 py-2">Tên Dịch vụ</th>
                                <th className="px-4 py-2 text-right">Giá thu khách</th>
                                <th className="px-4 py-2 text-right">Lương NV</th>
                                <th className="px-4 py-2 text-right">Lương CTV</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {makeupSingleServices.length > 0 ? makeupSingleServices.map(service => (
                                <tr key={service.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-2 font-medium text-app-primary">{service.name}</td>
                                    <td className="px-4 py-2 text-right font-mono text-gray-500">{service.price.toLocaleString()} đ</td>
                                    <td className="px-4 py-2 text-right font-mono font-bold text-green-600">{service.employeeSalary?.toLocaleString()} đ</td>
                                    <td className="px-4 py-2 text-right font-mono font-bold text-purple-600">{(service.freelancerSalary || service.employeeSalary)?.toLocaleString()} đ</td>
                                </tr>
                            )) : (
                                <tr><td colSpan={4} className="p-4 text-center text-gray-400 italic">Chưa có dịch vụ lẻ nào được cấu hình.</td></tr>
                            )}
                        </tbody>
                    </table>
                    <div className="p-2 bg-gray-50 text-xs text-gray-500 italic text-center border-t border-app">
                        * Để thay đổi mức lương này, vui lòng truy cập <strong>Bảng Giá Dịch Vụ {'>'} Dịch vụ lẻ</strong>.
                    </div>
                </div>

                <div className="p-4 rounded-lg border border-gray-200 bg-gray-50 dark:bg-gray-800 dark:border-gray-700 flex justify-between items-center">
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Phụ cấp đi lại (Makeup tại nhà / km)</span>
                    <div className="w-40">
                        <CurrencyInput
                            disabled={!canEdit}
                            value={String(isFreelancerPath ? (localRules.freelancer?.makeup?.['Cưới Studio']?.eventDay?.travelFeePerKm || 12000) : localRules.makeup['Cưới Studio']?.eventDay?.travelFeePerKm || 10000)}
                            onChange={val => handleFieldChange(isFreelancerPath ? 'freelancer.makeup.Cưới Studio.eventDay.travelFeePerKm' : 'makeup.Cưới Studio.eventDay.travelFeePerKm', Number(val))}
                            className={inputClass}
                        />
                    </div>
                </div>

                {/* --- NEW: MAKEUP TRAVEL FEE CALCULATION MODE (IN SALARY CONFIG) --- */}
                {!isFreelancerPath && (
                    <div className="p-4 rounded-lg border border-gray-200 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-700 flex justify-between items-center">
                        <div>
                            <span className="text-sm font-bold text-gray-700 dark:text-gray-300 block">Chế độ Tính phí Đi lại (Thu Khách)</span>
                            <span className="text-xs text-indigo-600 dark:text-indigo-400">Chọn "Nhập thủ công" để tự điền số tiền khi làm Hợp đồng.</span>
                        </div>
                        <div className="w-48">
                            <select
                                disabled={!canEdit}
                                // Note: We need to access SurchargeRates here essentially, but user asked for Salary Structure. 
                                // Actually, we added 'calculationMode' to SurchargeRates logic, BUT this page deals with SalaryRules.
                                // We probably need to store this in SalaryRules too OR accept that we are editing a global setting.
                                // Given the constraints, let's assume we store it in SalaryRules for now to satisfy the UI requirement, 
                                // AND verify if we should sync it.
                                // For now, let's add it to a new field in SalaryRules.makeup to keep it simple and local to this UI.
                                // We updated types.ts SurchargeRates.makeup.calculationMode. 
                                // We should ALSO update SalaryRules.makeup to have this if we want it here.
                                // Let's use `localRules.makeup.travelFeeMode` if added, or hijack an existing field?
                                // Better: Updates types.ts SalaryRules.makeup to include it.
                                value={(localRules.makeup as any).calculationMode || 'km'}
                                onChange={e => handleFieldChange('makeup.calculationMode', e.target.value)}
                                className={inputClass}
                            >
                                <option value="km">Tự động (Theo Km)</option>
                                <option value="manual">Nhập thủ công</option>
                            </select>
                        </div>
                    </div>
                )}


                {/* Note box: Thời điểm nhận lương Makeup */}
                <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-lg border border-rose-200 dark:border-rose-800">
                    <h5 className="text-xs font-bold uppercase text-rose-800 dark:text-rose-300 mb-2 flex items-center gap-2">
                        <ClockIcon className="h-4 w-4" />
                        Thời Điểm Nhận Lương
                    </h5>
                    <ul className="text-xs text-rose-700 dark:text-rose-200 space-y-1.5 list-disc list-inside">
                        <li>
                            <strong>Makeup Studio</strong>: Nhận khi xác nhận hoàn thành buổi makeup trên lịch làm việc
                        </li>
                        <li>
                            <strong>Makeup Tiệc</strong> (Cô dâu/Mẹ - Ăn hỏi/Cưới): Nhận khi xác nhận hoàn thành sự kiện trên lịch làm việc
                        </li>
                        <li className="text-[11px] italic opacity-90">
                            Ví dụ: Makeup cô dâu ngày ăn hỏi, Makeup mẹ ngày cưới...
                        </li>
                    </ul>
                </div>
            </div>
        )
    };

    const renderSingleServicesConfig = () => (
        <div className="p-6 text-center border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
            <DocumentTextIcon className="h-10 w-10 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-500 font-medium">Cấu hình giá và lương dịch vụ lẻ</p>
            <p className="text-xs text-gray-400 mt-1">Vui lòng truy cập menu <strong>Bảng Giá Dịch Vụ {'>'} Dịch vụ lẻ</strong> để chỉnh sửa chi tiết.</p>
        </div>
    );

    const renderFreelancerGeneralConfig = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
                <h4 className="font-bold text-purple-800 dark:text-purple-300 mb-3 text-sm uppercase flex items-center gap-2">
                    <UserGroupIcon className="h-5 w-5" /> Phụ cấp cơ bản
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-xs font-bold text-app-secondary mb-1">Lương cứng / Ngày (Nếu có)</label>
                        <CurrencyInput disabled={!canEdit} value={String(localRules.freelancer?.dailyWage || 0)} onChange={val => handleFieldChange('freelancer.dailyWage', Number(val))} className={inputClass} />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-app-secondary mb-1">Phụ cấp ăn trưa / Buổi</label>
                        <CurrencyInput disabled={!canEdit} value={String(localRules.freelancer?.mealAllowance || 0)} onChange={val => handleFieldChange('freelancer.mealAllowance', Number(val))} className={inputClass} />
                    </div>
                </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-app">
                <div className="flex justify-between items-center mb-4">
                    <h4 className="font-bold text-gray-700 dark:text-gray-200 text-sm uppercase flex items-center gap-2"><TrophyIcon className="h-5 w-5 text-yellow-500" /> Thưởng KPI (Theo số lượng Job)</h4>
                    {canEdit && <button onClick={handleAddFreelancerKPI} className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-2 py-1 rounded transition-colors">+ Thêm mốc</button>}
                </div>
                <div className="space-y-2">
                    {localRules.freelancer?.kpi?.map((tier, idx) => (
                        <div key={idx} className="flex items-center gap-4 p-2 bg-gray-50 dark:bg-gray-900/50 rounded border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500 font-bold">Mốc {idx + 1}:</span>
                                <input type="number" disabled={!canEdit} value={tier.threshold} onChange={e => handleUpdateFreelancerKPI(idx, 'threshold', Number(e.target.value))} className="w-16 p-1 text-sm border rounded text-center font-bold" />
                                <span className="text-xs text-gray-500">Job</span>
                            </div>
                            <div className="flex items-center gap-2 flex-grow">
                                <span className="text-xs text-gray-500">Thưởng:</span>
                                <CurrencyInput disabled={!canEdit} value={String(tier.amount)} onChange={val => handleUpdateFreelancerKPI(idx, 'amount', Number(val))} className="w-full p-1 text-sm border rounded text-right font-bold text-green-600" minimal />
                            </div>
                            {canEdit && <button onClick={() => handleRemoveFreelancerKPI(idx)} className="text-red-500 hover:bg-red-100 p-1 rounded"><TrashIcon className="h-4 w-4" /></button>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    // --- BONUS CONFIG RENDERER (ONLY FOR OFFICIAL STAFF) ---
    const renderBonusConfig = () => (
        <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 1. Attendance Bonus */}
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                    <h4 className="font-bold text-green-800 dark:text-green-300 mb-3 text-sm uppercase flex items-center gap-2">
                        <ClockIcon className="h-5 w-5" /> Thưởng Chuyên Cần
                    </h4>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-app-secondary mb-1">Mức thưởng (Đủ công)</label>
                            <CurrencyInput disabled={!canEdit} value={String(localRules.bonuses.attendance.amount)} onChange={val => handleFieldChange('bonuses.attendance.amount', Number(val))} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-app-secondary mb-1">Số ngày nghỉ phép tối đa (để được thưởng)</label>
                            <input type="number" disabled={!canEdit} value={localRules.bonuses.attendance.maxLeaveDays} onChange={e => handleFieldChange('bonuses.attendance.maxLeaveDays', Number(e.target.value))} className={inputClass} />
                        </div>
                    </div>
                </div>

                {/* 2. 5-Star Rating Bonus */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <h4 className="font-bold text-yellow-800 dark:text-yellow-300 mb-3 text-sm uppercase flex items-center gap-2">
                        <StarIcon className="h-5 w-5" /> Thưởng Đánh giá 5 Sao
                    </h4>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-app-secondary mb-1">Mức thưởng (Mỗi đánh giá)</label>
                            <CurrencyInput disabled={!canEdit} value={String(localRules.bonuses.fiveStarRating.amount)} onChange={val => handleFieldChange('bonuses.fiveStarRating.amount', Number(val))} className={inputClass} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-app-secondary mb-1">Điều kiện (Ghi chú)</label>
                            <input type="text" disabled={!canEdit} value={localRules.bonuses.fiveStarRating.condition} onChange={e => handleFieldChange('bonuses.fiveStarRating.condition', e.target.value)} className={inputClass} />
                        </div>
                    </div>
                </div>

                {/* 3. Excellent Staff */}
                <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
                    <h4 className="font-bold text-purple-800 dark:text-purple-300 mb-3 text-sm uppercase flex items-center gap-2">
                        <TrophyIcon className="h-5 w-5" /> Thưởng Nhân viên Xuất sắc
                    </h4>
                    <div>
                        <label className="block text-xs font-bold text-app-secondary mb-1">Mức thưởng (Tháng)</label>
                        <CurrencyInput disabled={!canEdit} value={String(localRules.bonuses.excellentStaff)} onChange={val => handleFieldChange('bonuses.excellentStaff', Number(val))} className={inputClass} />
                    </div>
                </div>
            </div>

            {/* 4. Sale KPI Bonus */}
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-app">
                <div className="flex justify-between items-center mb-4">
                    <h4 className="font-bold text-blue-700 dark:text-blue-300 text-sm uppercase flex items-center gap-2"><TrophyIcon className="h-5 w-5 text-yellow-500" /> Thưởng KPI Sale (Theo Hợp đồng)</h4>
                    {canEdit && <button onClick={handleAddSaleKPI} className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-2 py-1 rounded transition-colors">+ Thêm mốc</button>}
                </div>
                <div className="space-y-2">
                    {localRules.bonuses.kpi.sale.map((tier, idx) => (
                        <div key={idx} className="flex items-center gap-4 p-2 bg-gray-50 dark:bg-gray-900/50 rounded border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500 font-bold">Mốc {idx + 1}:</span>
                                <input type="number" disabled={!canEdit} value={tier.threshold} onChange={e => handleUpdateSaleKPI(idx, 'threshold', Number(e.target.value))} className="w-16 p-1 text-sm border rounded text-center font-bold" />
                                <span className="text-xs text-gray-500">HĐ</span>
                            </div>
                            <div className="flex items-center gap-2 flex-grow">
                                <span className="text-xs text-gray-500">Thưởng:</span>
                                <CurrencyInput disabled={!canEdit} value={String(tier.amount)} onChange={val => handleUpdateSaleKPI(idx, 'amount', Number(val))} className="w-full p-1 text-sm border rounded text-right font-bold text-green-600" minimal />
                            </div>
                            {canEdit && <button onClick={() => handleRemoveSaleKPI(idx)} className="text-red-500 hover:bg-red-100 p-1 rounded"><TrashIcon className="h-4 w-4" /></button>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    // --- NEW: PENALTY CONFIG RENDERER ---
    const renderPenaltyConfig = () => {
        const penalties = localRules.penalties || {};
        const groups = Object.keys(PENALTY_GROUP_LABELS);

        return (
            <div className="space-y-6 animate-fade-in">
                <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm mb-6">
                    <h4 className="font-bold text-red-800 dark:text-red-300 flex items-center gap-2 mb-1 text-sm uppercase">
                        <ExclamationTriangleIcon className="h-5 w-5" /> Quy chế Xử phạt Vi phạm
                    </h4>
                    <p className="text-xs text-red-700 dark:text-red-200">
                        Cấu hình mức phạt áp dụng cho các lỗi vi phạm thường gặp.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {groups.map(groupKey => {
                        const groupRules = penalties[groupKey] || [];
                        return (
                            <div key={groupKey} className="bg-white dark:bg-gray-800 rounded-lg border border-app shadow-sm overflow-hidden">
                                <div className="p-3 bg-gray-100 dark:bg-gray-700 border-b border-app font-bold text-xs uppercase text-gray-600 dark:text-gray-300">
                                    {PENALTY_GROUP_LABELS[groupKey]}
                                </div>
                                <div className="p-4 space-y-4">
                                    {groupRules.map((rule, idx) => (
                                        <div key={rule.id} className="flex flex-col gap-1 pb-3 border-b border-dashed border-gray-200 last:border-0 last:pb-0">
                                            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{rule.content}</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-gray-500 whitespace-nowrap">Mức phạt:</span>
                                                <div className="w-32">
                                                    <CurrencyInput
                                                        disabled={!canEdit}
                                                        value={String(rule.amount)}
                                                        onChange={val => handleUpdatePenalty(groupKey, idx, Number(val))}
                                                        className={`${inputClass} text-red-600 font-bold`}
                                                        minimal
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {groupRules.length === 0 && <p className="text-xs text-gray-400 italic">Chưa có quy định phạt.</p>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };


    return (
        <div className="space-y-6 max-w-6xl mx-auto pb-10">
            {/* Read-Only Notice Banner */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 rounded-r-lg shadow-sm mb-6">
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-full flex-shrink-0">
                        <DocumentTextIcon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                        <h4 className="font-bold text-blue-900 dark:text-blue-100 mb-1">📋 Trang Tham Khảo (Chỉ xem)</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                            Đây là nơi hiển thị <strong>cấu trúc lương hiện tại</strong> để nhân viên tham khảo.
                            {canEdit && (
                                <>
                                    {' '}Để <strong>chỉnh sửa cấu hình lương</strong>, vui lòng truy cập{' '}
                                    <strong className="underline">Bảng giá dịch vụ → Cấu hình Lương</strong>.
                                </>
                            )}
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 italic">
                            💡 Lương được tính dựa trên <strong>cấu hình tại thời điểm tạo hợp đồng</strong>, không bị ảnh hưởng bởi thay đổi sau này.
                        </p>
                    </div>
                </div>
            </div>

            {/* --- HISTORY HEADER & READ ONLY NOTICE --- */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-full"><CalendarDaysIcon className="h-6 w-6" /></div>
                    <div>
                        <h4 className="font-bold text-blue-900 dark:text-blue-100">Phiên bản Lương hiện tại</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300 mt-0.5">
                            Áp dụng từ: <strong>{new Date().toLocaleDateString('vi-VN')}</strong>
                        </p>
                        {isFreelancer && (
                            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1 italic font-bold">
                                * Bạn đang xem ở chế độ Cá nhân (Chỉ xem).
                            </p>
                        )}
                    </div>
                </div>
                {!isFreelancer && (
                    <button
                        onClick={() => setShowHistoryModal(true)}
                        className="text-sm font-bold text-blue-600 bg-white border border-blue-200 px-4 py-2 rounded-md hover:bg-blue-50 shadow-sm flex items-center gap-2"
                    >
                        <EyeIcon className="h-4 w-4" /> Xem lịch sử thay đổi
                    </button>
                )}
            </div>

            {/* History Modal */}
            {showHistoryModal && (() => {
                const currentRules = localRules;
                const categoryLabels: Record<string, string> = { Wedding: 'Cưới', PreWedding: 'Ngoại cảnh', WeddingAndPreWedding: 'Cưới + NC', Baby: 'Baby', Family: 'Gia đình', PSC: 'Chân dung', Kyuu: 'Kỷ Yếu', TetNewYear: 'Tết', Other: 'Khác' };
                const phaseLabels: Record<string, string> = { contract_signing: 'Ký HĐ', after_deposit: 'Sau cọc', after_shoot: 'Ngày chụp', after_concept: 'Sau concept', engagement_return: 'Trả ảnh ĂH', wedding_return: 'Trả ảnh cưới', after_delivery: 'Hoàn thành HĐ' };
                const fmt = (n?: number) => n != null ? n.toLocaleString('vi-VN') : '—';

                // Deep comparison helper
                const getDiffs = (oldRules: any, newRules: any) => {
                    const diffs: { label: string; old: string; new: string }[] = [];
                    // General
                    if (oldRules?.standardWorkingDays !== newRules?.standardWorkingDays) diffs.push({ label: 'Ngày công chuẩn', old: fmt(oldRules?.standardWorkingDays), new: fmt(newRules?.standardWorkingDays) });
                    if (oldRules?.otRate !== newRules?.otRate) diffs.push({ label: 'OT Rate', old: fmt(oldRules?.otRate) + 'đ', new: fmt(newRules?.otRate) + 'đ' });
                    if (oldRules?.bonuses?.attendance?.maxLeaveDays !== newRules?.bonuses?.attendance?.maxLeaveDays) diffs.push({ label: 'Nghỉ có lương', old: fmt(oldRules?.bonuses?.attendance?.maxLeaveDays) + ' ngày', new: fmt(newRules?.bonuses?.attendance?.maxLeaveDays) + ' ngày' });
                    if (oldRules?.bonuses?.attendance?.amount !== newRules?.bonuses?.attendance?.amount) diffs.push({ label: 'Thưởng chuyên cần', old: fmt(oldRules?.bonuses?.attendance?.amount) + 'đ', new: fmt(newRules?.bonuses?.attendance?.amount) + 'đ' });
                    if (oldRules?.bonuses?.fiveStarRating?.amount !== newRules?.bonuses?.fiveStarRating?.amount) diffs.push({ label: 'Thưởng 5 sao', old: fmt(oldRules?.bonuses?.fiveStarRating?.amount) + 'đ', new: fmt(newRules?.bonuses?.fiveStarRating?.amount) + 'đ' });
                    if (oldRules?.bonuses?.excellentStaff !== newRules?.bonuses?.excellentStaff) diffs.push({ label: 'Thưởng NV xuất sắc', old: fmt(oldRules?.bonuses?.excellentStaff) + 'đ', new: fmt(newRules?.bonuses?.excellentStaff) + 'đ' });
                    // Sale commission
                    const oldSale = JSON.stringify(oldRules?.sale || []);
                    const newSale = JSON.stringify(newRules?.sale || []);
                    if (oldSale !== newSale) diffs.push({ label: 'Hoa hồng Sale', old: `${(oldRules?.sale || []).length} quy tắc`, new: `${(newRules?.sale || []).length} quy tắc` });
                    // Reception commission
                    const oldRec = JSON.stringify(oldRules?.reception || []);
                    const newRec = JSON.stringify(newRules?.reception || []);
                    if (oldRec !== newRec) diffs.push({ label: 'Hoa hồng Lễ Tân', old: `${(oldRules?.reception || []).length} quy tắc`, new: `${(newRules?.reception || []).length} quy tắc` });
                    // Photo rules
                    const oldPhoto = JSON.stringify(oldRules?.photo || {});
                    const newPhoto = JSON.stringify(newRules?.photo || {});
                    if (oldPhoto !== newPhoto) diffs.push({ label: 'Lương Photo', old: `${Object.keys(oldRules?.photo || {}).length} gói`, new: `${Object.keys(newRules?.photo || {}).length} gói` });
                    // Makeup rules
                    const oldMakeup = JSON.stringify(oldRules?.makeup || {});
                    const newMakeup = JSON.stringify(newRules?.makeup || {});
                    if (oldMakeup !== newMakeup) diffs.push({ label: 'Lương Makeup', old: `${Object.keys(oldRules?.makeup || {}).length} gói`, new: `${Object.keys(newRules?.makeup || {}).length} gói` });
                    // Upsell
                    const oldUpsell = JSON.stringify(oldRules?.upsell || {});
                    const newUpsell = JSON.stringify(newRules?.upsell || {});
                    if (oldUpsell !== newUpsell) diffs.push({ label: 'Thưởng Upsell', old: 'Có thay đổi', new: 'Đã cập nhật' });
                    // Penalties
                    const oldPen = JSON.stringify(oldRules?.penalties || {});
                    const newPen = JSON.stringify(newRules?.penalties || {});
                    if (oldPen !== newPen) diffs.push({ label: 'Chế độ phạt', old: 'Có thay đổi', new: 'Đã cập nhật' });
                    // KPI
                    const oldKpi = JSON.stringify(oldRules?.bonuses?.kpi || {});
                    const newKpi = JSON.stringify(newRules?.bonuses?.kpi || {});
                    if (oldKpi !== newKpi) diffs.push({ label: 'KPI', old: 'Có thay đổi', new: 'Đã cập nhật' });
                    // Freelancer
                    const oldFl = JSON.stringify(oldRules?.freelancer || {});
                    const newFl = JSON.stringify(newRules?.freelancer || {});
                    if (oldFl !== newFl) diffs.push({ label: 'CTV (Freelancer)', old: 'Có thay đổi', new: 'Đã cập nhật' });
                    return diffs;
                };

                // Helper to render commission row with clear percent/amount label
                const renderCommRow = (s: any) => (
                    <div className="flex justify-between items-center">
                        <span>{categoryLabels[s.category] || s.category}</span>
                        <span className="font-bold flex items-center gap-1.5">
                            {s.type === 'percent' ? (
                                <><span className="text-blue-600">{s.value}%</span><span className="text-[9px] bg-blue-100 text-blue-600 px-1 py-0.5 rounded font-medium">phần trăm</span></>
                            ) : (
                                <span>{fmt(s.value)}đ</span>
                            )}
                            {s.paymentPhase && <span className="text-[9px] text-gray-400">({phaseLabels[s.paymentPhase] || s.paymentPhase})</span>}
                        </span>
                    </div>
                );

                // Collapsible section wrapper
                const Section: React.FC<{ icon: string; title: string; count?: number; defaultOpen?: boolean; children: React.ReactNode }> = ({ icon, title, count, defaultOpen, children }) => (
                    <details className="group border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden" open={defaultOpen}>
                        <summary className="flex justify-between items-center px-3 py-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors select-none list-none">
                            <span className="font-bold text-gray-700 dark:text-gray-200">{icon} {title}</span>
                            <div className="flex items-center gap-2">
                                {count != null && <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-500 px-1.5 py-0.5 rounded-full">{count}</span>}
                                <span className="text-gray-400 text-[10px] group-open:rotate-180 transition-transform">▼</span>
                            </div>
                        </summary>
                        <div className="border-t border-gray-100 dark:border-gray-700 p-2.5 space-y-1 bg-gray-50/50 dark:bg-gray-800/50">
                            {children}
                        </div>
                    </details>
                );

                // Render detail of a rule set
                const renderRuleDetail = (r: any) => (
                    <div className="space-y-2.5 text-xs">
                        {/* General */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2 text-center">
                                <p className="text-[10px] text-blue-500 font-bold uppercase">Công chuẩn</p>
                                <p className="font-bold text-sm">{fmt(r?.standardWorkingDays)} ngày</p>
                            </div>
                            <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-2 text-center">
                                <p className="text-[10px] text-purple-500 font-bold uppercase">OT Rate</p>
                                <p className="font-bold text-sm">{fmt(r?.otRate)}đ</p>
                            </div>
                            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-2 text-center">
                                <p className="text-[10px] text-green-500 font-bold uppercase">Nghỉ có lương</p>
                                <p className="font-bold text-sm">{fmt(r?.bonuses?.attendance?.maxLeaveDays)} ngày</p>
                            </div>
                            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2 text-center">
                                <p className="text-[10px] text-amber-500 font-bold uppercase">Chuyên cần</p>
                                <p className="font-bold text-sm">{fmt(r?.bonuses?.attendance?.amount)}đ</p>
                            </div>
                        </div>

                        {/* Sale */}
                        {(r?.sale || []).length > 0 && (
                            <Section icon="💼" title="Hoa hồng Sale" count={(r.sale as any[]).length} defaultOpen={false}>
                                {(r.sale as any[]).map((s: any, i: number) => <div key={i}>{renderCommRow(s)}</div>)}
                            </Section>
                        )}
                        {/* Reception */}
                        {(r?.reception || []).length > 0 && (
                            <Section icon="🎀" title="Hoa hồng Lễ Tân" count={(r.reception as any[]).length} defaultOpen={false}>
                                {(r.reception as any[]).map((s: any, i: number) => <div key={i}>{renderCommRow(s)}</div>)}
                            </Section>
                        )}
                        {/* Photo */}
                        {Object.keys(r?.photo || {}).length > 0 && (
                            <Section icon="📷" title="Lương Photo" count={Object.keys(r.photo).length} defaultOpen={false}>
                                {Object.entries(r.photo).map(([cat, rule]: [string, any]) => (
                                    <div key={cat} className="border-b border-gray-100 dark:border-gray-700 pb-1 last:border-0 last:pb-0">
                                        <div className="font-medium text-gray-700 dark:text-gray-200 mb-0.5">{categoryLabels[cat] || cat}</div>
                                        {rule?.type === 'fixed' ? (
                                            <div className="flex justify-between pl-2"><span className="text-gray-500">Trọn gói</span><span className="font-bold">{fmt(rule?.value)}đ/bộ</span></div>
                                        ) : (
                                            <>
                                                <div className="flex justify-between pl-2"><span className="text-gray-500">Concept</span><span className="font-bold">{fmt(rule?.perConcept)}đ/concept</span></div>
                                                {rule?.perPhoto != null && <div className="flex justify-between pl-2"><span className="text-gray-500">Ảnh sửa</span><span className="font-bold">{typeof rule.perPhoto === 'object' ? `${fmt(rule.perPhoto.baseRate)}đ/ảnh` : `${fmt(rule.perPhoto)}đ/ảnh`}</span></div>}
                                            </>
                                        )}
                                    </div>
                                ))}
                            </Section>
                        )}
                        {/* Makeup */}
                        {Object.keys(r?.makeup || {}).length > 0 && (
                            <Section icon="💄" title="Lương Makeup" count={Object.keys(r.makeup).length} defaultOpen={false}>
                                {Object.entries(r.makeup).map(([cat, rule]: [string, any]) => (
                                    <div key={cat} className="border-b border-gray-100 dark:border-gray-700 pb-1 last:border-0 last:pb-0">
                                        <div className="font-medium text-gray-700 dark:text-gray-200 mb-0.5">{categoryLabels[cat] || cat}</div>
                                        {rule?.type === 'fixed' ? (
                                            <div className="flex justify-between pl-2"><span className="text-gray-500">Trọn gói</span><span className="font-bold">{fmt(rule?.value)}đ/bộ</span></div>
                                        ) : (
                                            <>
                                                <div className="flex justify-between pl-2"><span className="text-gray-500">Layout đầu</span><span className="font-bold">{fmt(rule?.studio?.firstConcept)}đ</span></div>
                                                <div className="flex justify-between pl-2"><span className="text-gray-500">Layout tiếp theo</span><span className="font-bold">{fmt(rule?.studio?.nextConcept)}đ</span></div>
                                                {cat === 'Gia đình' && (rule?.studio?.childFirstConcept || rule?.studio?.childNextConcept) ? (
                                                    <>
                                                        <div className="flex justify-between pl-4 text-pink-600"><span className="text-pink-500">👧 Con gái nhỏ đầu</span><span className="font-bold">{fmt(rule?.studio?.childFirstConcept)}đ</span></div>
                                                        <div className="flex justify-between pl-4 text-pink-600"><span className="text-pink-500">👧 Con gái nhỏ tiếp</span><span className="font-bold">{fmt(rule?.studio?.childNextConcept)}đ</span></div>
                                                    </>
                                                ) : null}
                                            </>
                                        )}
                                        {rule?.eventDay && (
                                            <div className="flex justify-between pl-2"><span className="text-gray-500">Ngày sự kiện</span><span className="font-bold">{fmt(rule.eventDay.base)}đ</span></div>
                                        )}
                                    </div>
                                ))}
                            </Section>
                        )}
                        {/* Upsell */}
                        {r?.upsell && (
                            <Section icon="🎁" title="Thưởng Upsell" defaultOpen={false}>
                                {r.upsell.printProduct && <div className="flex justify-between"><span>In ảnh (Photo)</span><span className="font-bold">{fmt(r.upsell.printProduct.photo)}đ</span></div>}
                                {r.upsell.printProduct && <div className="flex justify-between"><span>In ảnh (Lễ tân)</span><span className="font-bold">{fmt(r.upsell.printProduct.reception)}đ</span></div>}
                                {r.upsell.extraRental && <div className="flex justify-between"><span>Thuê đồ</span><span className="font-bold">{fmt(r.upsell.extraRental.reception)}đ</span></div>}
                            </Section>
                        )}

                        {/* Rank overrides */}
                        {(r?.staffRanks || []).length > 0 && r?.rankSalaryOverrides && Object.keys(r.rankSalaryOverrides).length > 0 && (
                            <Section icon="🏅" title="Cấp bậc" count={(r.staffRanks as any[]).length} defaultOpen={true}>
                                <div className="space-y-2">
                                    {(r.staffRanks as any[]).map((rank: any) => {
                                        const ov = r.rankSalaryOverrides?.[rank.id];
                                        if (!ov) return null;
                                        const hasData = (ov.sale || []).length > 0 || (ov.reception || []).length > 0 || Object.keys(ov.photo || {}).length > 0 || Object.keys(ov.makeup || {}).length > 0;
                                        if (!hasData) return null;
                                        return (
                                            <details key={rank.id} className="border rounded-lg overflow-hidden" style={{ borderColor: rank.color || '#D1D5DB' }} open>
                                                <summary className="flex items-center gap-2 px-3 py-1.5 cursor-pointer select-none list-none" style={{ backgroundColor: (rank.color || '#3B82F6') + '15' }}>
                                                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: rank.color || '#3B82F6' }}></span>
                                                    <span className="font-bold text-xs">{rank.name}</span>
                                                    <span className="text-gray-400 text-[10px] ml-auto group-open:rotate-180">▼</span>
                                                </summary>
                                                <div className="border-t p-2.5 space-y-2" style={{ borderColor: rank.color ? rank.color + '40' : '#E5E7EB' }}>
                                                    {(ov.sale || []).length > 0 && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-400 mb-0.5">💼 Sale</p>
                                                            {(ov.sale as any[]).map((s: any, i: number) => <div key={i}>{renderCommRow(s)}</div>)}
                                                        </div>
                                                    )}
                                                    {(ov.reception || []).length > 0 && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-400 mb-0.5">🎀 Lễ Tân</p>
                                                            {(ov.reception as any[]).map((s: any, i: number) => <div key={i}>{renderCommRow(s)}</div>)}
                                                        </div>
                                                    )}
                                                    {Object.keys(ov.photo || {}).length > 0 && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-400 mb-0.5">📷 Photo</p>
                                                            {Object.entries(ov.photo).map(([cat, rule]: [string, any]) => (
                                                                <div key={cat} className="border-b border-gray-100 dark:border-gray-700 pb-1 last:border-0 last:pb-0">
                                                                    <div className="font-medium text-gray-600 mb-0.5 text-[11px]">{categoryLabels[cat] || cat}</div>
                                                                    {rule?.type === 'fixed' ? (
                                                                        <div className="flex justify-between pl-2"><span className="text-gray-500">Trọn gói</span><span className="font-bold">{fmt(rule?.value)}đ/bộ</span></div>
                                                                    ) : (
                                                                        <>
                                                                            <div className="flex justify-between pl-2"><span className="text-gray-500">Concept</span><span className="font-bold">{fmt(rule?.perConcept)}đ/concept</span></div>
                                                                            {rule?.perPhoto != null && <div className="flex justify-between pl-2"><span className="text-gray-500">Ảnh sửa</span><span className="font-bold">{typeof rule.perPhoto === 'object' ? `${fmt(rule.perPhoto.baseRate)}đ/ảnh` : `${fmt(rule.perPhoto)}đ/ảnh`}</span></div>}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                    {Object.keys(ov.makeup || {}).length > 0 && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-400 mb-0.5">💄 Makeup</p>
                                                            {Object.entries(ov.makeup).map(([cat, rule]: [string, any]) => (
                                                                <div key={cat} className="border-b border-gray-100 dark:border-gray-700 pb-1 last:border-0 last:pb-0">
                                                                    <div className="font-medium text-gray-600 mb-0.5 text-[11px]">{categoryLabels[cat] || cat}</div>
                                                                    {rule?.type === 'fixed' ? (
                                                                        <div className="flex justify-between pl-2"><span className="text-gray-500">Trọn gói</span><span className="font-bold">{fmt(rule?.value)}đ/bộ</span></div>
                                                                    ) : (
                                                                        <>
                                                                            <div className="flex justify-between pl-2"><span className="text-gray-500">Layout đầu</span><span className="font-bold">{fmt(rule?.studio?.firstConcept)}đ</span></div>
                                                                            <div className="flex justify-between pl-2"><span className="text-gray-500">Layout tiếp theo</span><span className="font-bold">{fmt(rule?.studio?.nextConcept)}đ</span></div>
                                                                        </>
                                                                    )}
                                                                    {rule?.eventDay && (
                                                                        <div className="flex justify-between pl-2"><span className="text-gray-500">Ngày sự kiện</span><span className="font-bold">{fmt(rule.eventDay.base)}đ</span></div>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </details>
                                        );
                                    })}
                                </div>
                            </Section>
                        )}
                    </div>
                );

                return (
                    <div className="fixed inset-0 bg-black/60 z-[100] flex justify-center items-center p-4" onClick={() => setShowHistoryModal(false)}>
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                            <div className="flex justify-between items-center p-5 border-b border-gray-200 dark:border-gray-700">
                                <h3 className="text-lg font-bold">📋 Lịch sử Cấu trúc Lương</h3>
                                <button onClick={() => setShowHistoryModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">✕</button>
                            </div>
                            <div className="overflow-y-auto flex-1 p-5 space-y-3">
                                {history.map((ver, idx) => {
                                    const isCurrent = idx === 0;
                                    const diffs = !isCurrent ? getDiffs(ver.rules, currentRules) : [];
                                    return (
                                        <details key={idx} className={`group border rounded-xl overflow-hidden transition-all ${isCurrent ? 'border-green-300 bg-green-50/50 dark:bg-green-900/10' : 'border-gray-200 dark:border-gray-700'}`}>
                                            <summary className="flex justify-between items-center p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors select-none list-none">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${isCurrent ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'}`}>
                                                        {history.length - idx}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm">Phiên bản {history.length - idx}</p>
                                                        <p className="text-xs text-gray-500">Hiệu lực: {new Date(ver.effectiveDate).toLocaleDateString('vi-VN')}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {!isCurrent && diffs.length > 0 && (
                                                        <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">{diffs.length} thay đổi</span>
                                                    )}
                                                    <span className={`text-xs px-2 py-1 rounded-full font-bold ${isCurrent ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                                        {isCurrent ? 'Đang dùng' : 'Lưu trữ'}
                                                    </span>
                                                    <span className="text-gray-400 group-open:rotate-180 transition-transform text-xs">▼</span>
                                                </div>
                                            </summary>
                                            <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-4">
                                                {/* Diff comparison */}
                                                {!isCurrent && diffs.length > 0 && (
                                                    <div>
                                                        <p className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-2">⚡ So sánh với phiên bản hiện tại</p>
                                                        <div className="bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800 rounded-lg overflow-hidden">
                                                            <table className="w-full text-xs">
                                                                <thead>
                                                                    <tr className="bg-orange-100 dark:bg-orange-900/30">
                                                                        <th className="text-left p-2 font-bold">Hạng mục</th>
                                                                        <th className="text-center p-2 font-bold text-red-600">Phiên bản này</th>
                                                                        <th className="text-center p-2 font-bold text-green-600">Hiện tại</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {diffs.map((d, di) => (
                                                                        <tr key={di} className="border-t border-orange-100 dark:border-orange-800/50">
                                                                            <td className="p-2 font-medium">{d.label}</td>
                                                                            <td className="p-2 text-center text-red-600 bg-red-50/50 dark:bg-red-900/10">{d.old}</td>
                                                                            <td className="p-2 text-center text-green-600 bg-green-50/50 dark:bg-green-900/10">{d.new}</td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                )}
                                                {isCurrent && <p className="text-xs text-green-600 italic font-medium">✅ Đây là phiên bản đang được sử dụng.</p>}
                                                {/* Full detail */}
                                                <div>
                                                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">📄 Chi tiết bảng lương</p>
                                                    {renderRuleDetail(ver.rules)}
                                                </div>
                                            </div>
                                        </details>
                                    );
                                })}
                                {history.length === 0 && <p className="text-center text-gray-400 text-sm py-8">Chưa có lịch sử thay đổi.</p>}
                            </div>
                            <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                                <button onClick={() => setShowHistoryModal(false)} className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg font-bold text-sm transition-colors">Đóng</button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h3 className="text-xl font-bold text-app-primary uppercase tracking-tight">
                    {isFreelancer ? 'Chi tiết Thù lao (Freelancer)' : 'Cấu hình Lương, Thưởng & Phạt'}
                </h3>
                {canEdit && (
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={!hasChanges}
                        className={`px-8 py-2.5 rounded-lg font-bold shadow-md transition-all uppercase text-sm ${!hasChanges ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                    >
                        Lưu thay đổi (Tạo phiên bản mới)
                    </button>
                )}
            </div>

            {/* --- CONFIGURATION SETTINGS --- */}
            {canEdit && renderConfigurationSettings()}

            {/* --- GENERAL CONFIG: Standard Working Days & OT Rate --- */}
            {canEdit && !isFreelancer && (
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-app shadow-sm mb-6 grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div className="flex-1">
                        <label className={labelClass}>Số ngày công chuẩn (Tháng)</label>
                        <input
                            type="number"
                            disabled={!canEdit}
                            value={localRules.standardWorkingDays || 26}
                            onChange={e => handleFieldChange('standardWorkingDays', Number(e.target.value))}
                            className={inputClass}
                        />
                        <p className="text-[10px] text-gray-500 mt-1">Dùng để tính lương ngày công thực tế.</p>
                    </div>
                    <div className="flex-1">
                        <label className={labelClass}>Đơn giá Tăng ca (OT/Giờ)</label>
                        <CurrencyInput
                            disabled={!canEdit}
                            value={String(localRules.otRate || 30000)}
                            onChange={val => handleFieldChange('otRate', Number(val))}
                            className={inputClass}
                        />
                        <p className="text-[10px] text-gray-500 mt-1 italic">Ba mươi nghìn đồng.</p>
                    </div>
                    <div className="flex-1">
                        <label className={labelClass}>Nghỉ có lương (Ngày/Tháng)</label>
                        <input
                            type="number"
                            min={0}
                            max={30}
                            disabled={!canEdit}
                            value={localRules.bonuses?.attendance?.maxLeaveDays ?? 2}
                            onChange={e => handleFieldChange('bonuses.attendance.maxLeaveDays', Math.min(30, Math.max(0, Number(e.target.value))))}
                            className={inputClass}
                        />
                        <p className="text-[10px] text-gray-500 mt-1">Số ngày nghỉ có lương tối đa. Đồng bộ với mục Chính sách.</p>
                    </div>
                    <div className="flex-1">
                        <label className={labelClass}>Ngày trả lương</label>
                        <input
                            type="number"
                            min={1}
                            max={31}
                            disabled={!canEdit}
                            value={payrollSettings.paymentDay}
                            onChange={e => setPayrollSettings(prev => ({ ...prev, paymentDay: Math.min(31, Math.max(1, Number(e.target.value))) }))}
                            className={inputClass}
                        />
                        <p className="text-[10px] text-gray-500 mt-1">Ngày thanh toán lương hàng tháng.</p>
                    </div>
                    <div className="flex-1">
                        <label className={labelClass}>Ngày chốt công</label>
                        <div className="flex items-center gap-2">
                            {payrollSettings.closingDay === 0 ? (
                                <div className="flex-1 px-3 py-2 rounded-lg border border-green-200 bg-green-50 dark:bg-green-900/20 text-sm font-bold text-green-700 dark:text-green-400 text-center">
                                    Cuối tháng
                                </div>
                            ) : (
                                <input
                                    type="number"
                                    min={1}
                                    max={31}
                                    disabled={!canEdit}
                                    value={payrollSettings.closingDay}
                                    onChange={e => setPayrollSettings(prev => ({ ...prev, closingDay: Math.min(31, Math.max(1, Number(e.target.value))) }))}
                                    className={inputClass}
                                />
                            )}
                        </div>
                        <label className="flex items-center gap-2 mt-2 cursor-pointer">
                            <input
                                type="checkbox"
                                disabled={!canEdit}
                                checked={payrollSettings.closingDay === 0}
                                onChange={e => setPayrollSettings(prev => ({ ...prev, closingDay: e.target.checked ? 0 : 25 }))}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-xs text-gray-500">Chốt cuối tháng</span>
                        </label>
                    </div>
                </div>
            )}

            {/* Top Level Tabs: Product vs Bonus vs Penalty */}
            <div className="flex bg-app-bg p-1 rounded-xl border border-app shadow-inner overflow-x-auto">
                <button
                    onClick={() => setActiveTab('salary_product')}
                    className={`flex-1 py-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 uppercase tracking-wider whitespace-nowrap px-4 ${activeTab === 'salary_product' ? 'bg-white dark:bg-gray-700 text-blue-600 shadow-md' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <BanknotesIcon className="h-5 w-5" /> Lương Sản phẩm
                </button>
                {!isFreelancer && (
                    <>
                        <button
                            onClick={() => setActiveTab('bonus')}
                            className={`flex-1 py-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 uppercase tracking-wider whitespace-nowrap px-4 ${activeTab === 'bonus' ? 'bg-white dark:bg-gray-700 text-green-600 shadow-md' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <TrophyIcon className="h-5 w-5" /> Chế độ Thưởng
                        </button>
                        <button
                            onClick={() => setActiveTab('penalty')}
                            className={`flex-1 py-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 uppercase tracking-wider whitespace-nowrap px-4 ${activeTab === 'penalty' ? 'bg-white dark:bg-gray-700 text-red-600 shadow-md' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            <ExclamationTriangleIcon className="h-5 w-5" /> Chế độ Phạt
                        </button>
                    </>
                )}
            </div>

            <div className="bg-app-card p-6 rounded-2xl shadow-xl border border-app min-h-[500px]">
                {activeTab === 'salary_product' && (
                    <div className="space-y-6">
                        {/* Level 2 Tabs: Official vs Freelancer vs Apprentice */}
                        {!isFreelancer && (
                            <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4 overflow-x-auto">
                                <button onClick={() => setStaffTypeTab('Official')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${staffTypeTab === 'Official' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}><BriefcaseIcon className="h-4 w-4" /> Nhân viên chính thức</button>
                                <button onClick={() => setStaffTypeTab('Freelancer')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${staffTypeTab === 'Freelancer' ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}><UserGroupIcon className="h-4 w-4" /> Freelancer (CTV)</button>
                                <button onClick={() => setStaffTypeTab('Apprentice')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${staffTypeTab === 'Apprentice' ? 'border-teal-600 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}><AcademicCapIcon className="h-4 w-4" /> Học viên</button>
                            </div>
                        )}

                        {/* Level 3 Tabs: Teams */}
                        {staffTypeTab === 'Official' && !isFreelancer ? (
                            <>
                                <div className="flex space-x-2 mb-4 overflow-x-auto pb-2">
                                    {teams.filter(t => enabledSalaryTeams.includes(t.id)).map((t) => (
                                        <button
                                            key={t.id}
                                            onClick={() => setActiveTeamTab(t.id)}
                                            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border ${activeTeamTab === t.id ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                        >
                                            {TEAM_TRANSLATIONS[t.name] || t.name}
                                        </button>
                                    ))}
                                    {/* Keep SingleServices manual tab */}
                                    <button onClick={() => setActiveTeamTab('SingleServices')} className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border ${activeTeamTab === 'SingleServices' ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}>Dịch vụ lẻ</button>
                                </div>
                                <div className="pt-2">
                                    {(() => {
                                        if (activeTeamTab === 'SingleServices') return renderSingleServicesConfig();

                                        const currentTeam = teams.find(t => t.id === activeTeamTab);
                                        // If team is enabled but not in teams list (edge case), or hidden
                                        if (!currentTeam || !enabledSalaryTeams.includes(currentTeam.id)) return <p className="text-gray-400 italic">Nhóm không tồn tại hoặc chưa được kích hoạt.</p>;

                                        // DATA-DRIVEN: Check actual configured data, not hardcoded salaryModes
                                        const teamId = currentTeam.id;

                                        // Check if team has percent/commission data configured
                                        const percentData = getTeamRules(teamId, 'percent');
                                        const hasPercentData = Array.isArray(percentData) && percentData.length > 0 && percentData.some((r: any) => r.value > 0 || r.type === 'amount');

                                        // Check if team has product data configured (photo/makeup/editor objects with values)
                                        const productData = getTeamRules(teamId, 'product');
                                        const hasProductData = productData && typeof productData === 'object' && !Array.isArray(productData) && Object.keys(productData).length > 0;

                                        // Also check if the team config in SalarySettings has any active reference
                                        // For teams like Photo: check photo rules; for Makeup: check makeup rules
                                        const isKnownProductTeam = ['photo', 'makeup', 'editor'].includes(teamId);
                                        const showProduct = hasProductData || isKnownProductTeam;
                                        const showPercent = hasPercentData;

                                        // If nothing configured at all, show a helpful message
                                        if (!showPercent && !showProduct) {
                                            return (
                                                <div className="bg-gray-50 dark:bg-gray-800 border border-dashed border-gray-300 rounded-lg p-8 text-center">
                                                    <p className="text-gray-400 text-sm">Chưa có dữ liệu lương được cấu hình cho team <strong>{TEAM_TRANSLATIONS[currentTeam.name] || currentTeam.name}</strong>.</p>
                                                    <p className="text-gray-400 text-xs mt-1">Vui lòng cấu hình trong mục Bảng Giá Dịch Vụ → Gói Combo.</p>
                                                </div>
                                            );
                                        }

                                        return (
                                            <div className="space-y-6">
                                                {/* Only show percent/fixed config if team has actual percent data */}
                                                {showPercent && renderPercentConfig(currentTeam.id)}

                                                {/* Render Product Config if team has product data */}
                                                {showProduct && (
                                                    <div className={showPercent ? "mt-8 pt-8 border-t border-dashed border-gray-300" : ""}>
                                                        {showPercent && (
                                                            <div className="mb-4">
                                                                <h5 className="text-sm font-bold text-gray-500 uppercase">Cấu hình Lương Sản phẩm (Mở rộng)</h5>
                                                                <p className="text-xs text-gray-400">Các cấu hình dưới đây áp dụng khi chấm công theo đơn vị sản phẩm (Concept/Ảnh).</p>
                                                            </div>
                                                        )}
                                                        {renderProductConfig(currentTeam.id)}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </>
                        ) : staffTypeTab === 'Freelancer' || isFreelancer ? (
                            <>
                                {!isFreelancer && (
                                    <div className="flex space-x-2 mb-4 overflow-x-auto pb-2">
                                        {[{ id: 'Photo', label: 'Freelancer Photo' }, { id: 'Makeup', label: 'Freelancer Makeup' }, { id: 'Reception', label: 'Freelancer Lễ Tân' }, { id: 'General', label: 'Cài đặt chung' }].map((team) => (
                                            <button key={team.id} onClick={() => setActiveFreelancerTab(team.id as FreelancerTab)} className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border ${activeFreelancerTab === team.id ? 'bg-purple-600 text-white border-purple-600' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}>{team.label}</button>
                                        ))}
                                    </div>
                                )}
                                <div className="pt-2">
                                    {activeFreelancerTab === 'Photo' && renderProductConfig('photo', true)}
                                    {activeFreelancerTab === 'Makeup' && renderMakeupConfig('freelancer.')}
                                    {activeFreelancerTab === 'Reception' && renderPercentConfig('reception', true)}
                                    {activeFreelancerTab === 'General' && renderFreelancerGeneralConfig()}
                                </div>
                            </>
                        ) : (
                            <div>
                                <p className="text-gray-500 italic p-4 text-center">Chế độ Học viên hiện tại được áp dụng theo % so với mức chuẩn của Freelancer/Chính thức.</p>
                                <div className="bg-teal-50 p-4 rounded border border-teal-200">
                                    <h4 className="font-bold text-teal-800 text-sm uppercase mb-3 flex items-center gap-2"><AcademicCapIcon className="h-5 w-5" /> Cấu hình Học viên</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className={labelClass}>Tỷ lệ Lương sản phẩm so với mức chuẩn (%)</label>
                                            <CurrencyInput disabled={!canEdit} value={String(localRules.apprentice?.productSalaryRate || 70)} onChange={val => handleFieldChange('apprentice.productSalaryRate', Number(val))} className={inputClass} />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Tỷ lệ Thưởng KPI so với mức chuẩn (%)</label>
                                            <CurrencyInput disabled={!canEdit} value={String(localRules.apprentice?.bonusRate || 60)} onChange={val => handleFieldChange('apprentice.bonusRate', Number(val))} className={inputClass} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 
                  HIDE BONUS CONFIG IF FREELANCER TAB IS ACTIVE
                  We check staffTypeTab here. If user is a Freelancer or Manager selecting Freelancer tab, 
                  they shouldn't see the global 5-star / Attendance bonus config which applies to official staff.
                */}
                {activeTab === 'bonus' && !isFreelancer && staffTypeTab !== 'Freelancer' && (
                    renderBonusConfig()
                )}

                {/* Fallback message if trying to access Bonus tab while on Freelancer Mode */}
                {activeTab === 'bonus' && staffTypeTab === 'Freelancer' && (
                    <div className="text-center p-8 bg-gray-50 rounded-lg border border-dashed">
                        <p className="text-gray-500">Chế độ thưởng 5 sao và chuyên cần không áp dụng cho nhóm Freelancer.</p>
                        <p className="text-xs text-gray-400 mt-2">Vui lòng cấu hình KPI Freelancer trong tab "Lương Sản Phẩm {'>'} Cài đặt chung".</p>
                    </div>
                )}

                {activeTab === 'penalty' && !isFreelancer && (
                    renderPenaltyConfig()
                )}
            </div>
        </div>
    );
};

export default SalaryStructure;
