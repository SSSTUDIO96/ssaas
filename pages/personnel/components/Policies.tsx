
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useSettings } from '../../../contexts/AppContext';
import { initialSurchargeRates } from '../../../data/settingsData';
import {
    UserGroupIcon,
    CheckBadgeIcon,
    ShieldCheckIcon,
    CurrencyDollarIcon,
    InformationCircleIcon,
    ExclamationTriangleIcon,
    HeartIcon,
    TrophyIcon,
    AcademicCapIcon,
    CheckCircleIcon,
    ArchiveBoxIcon,
    CameraIcon,
    SparklesIcon,
    MapPinIcon,
    ClockIcon,
    LightBulbIcon,
    PencilIcon
} from '../../contracts/components/shared/Icons';
import { Cog6ToothIcon, XMarkIcon, LockClosedIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { Team, Page, PersonnelPolicyConfig, TeamPolicy } from '../../../types';

// ─── Shared Sub-Components ───────────────────────────────────────────────────

const RuleItem: React.FC<{ text: string | React.ReactNode }> = ({ text }) => (
    <div className="flex items-start gap-3 text-sm text-gray-700 dark:text-gray-300">
        <CheckCircleIcon className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
        <span className="leading-relaxed">{text}</span>
    </div>
);

const SectionHeader: React.FC<{ icon: React.ReactNode, title: string, colorClass: string }> = ({ icon, title, colorClass }) => (
    <div className="flex items-center gap-3 mb-6">
        <div className={`p-2.5 rounded-xl ${colorClass} shadow-sm`}>
            {icon}
        </div>
        <h4 className="font-bold text-gray-800 dark:text-white text-lg tracking-tight">{title}</h4>
    </div>
);

// ─── Salary Data Lock Overlay ────────────────────────────────────────────────
const SalaryLockOverlay: React.FC<{ isEditing: boolean; onNavigate?: () => void }> = ({ isEditing, onNavigate }) => {
    const [showTooltip, setShowTooltip] = useState(false);

    if (!isEditing) return null;

    return (
        <div
            className="absolute inset-0 z-20 cursor-not-allowed group"
            onClick={(e) => {
                e.stopPropagation();
                setShowTooltip(true);
                setTimeout(() => setShowTooltip(false), 3000);
            }}
        >
            {/* Semi-transparent overlay */}
            <div className="absolute inset-0 bg-gray-100/40 dark:bg-gray-900/30 rounded-lg backdrop-blur-[1px] flex items-center justify-center">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/90 dark:bg-gray-800/90 rounded-full shadow-sm border border-gray-200 dark:border-gray-600 text-xs font-medium text-gray-500">
                    <LockClosedIcon className="h-3.5 w-3.5" />
                    Dữ liệu hệ thống
                </div>
            </div>

            {/* Tooltip on click */}
            {showTooltip && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 animate-fade-in">
                    <div className="bg-gray-900 text-white text-xs rounded-xl px-4 py-3 shadow-xl max-w-xs text-center">
                        <p className="font-bold mb-1">⚠️ Dữ liệu tự động</p>
                        <p className="opacity-80 mb-2">Số liệu này được tính từ <b>Cài đặt Lương</b>.</p>
                        {onNavigate && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onNavigate(); }}
                                className="mt-1 px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition-colors"
                            >
                                Đi tới Cài đặt Lương →
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// ─── Inline Editable List ─────────────────────────────────────────────────────
const EditableList: React.FC<{
    items: string[];
    onChange: (items: string[]) => void;
    isEditing: boolean;
    renderItem?: (item: string, idx: number) => React.ReactNode;
    placeholder?: string;
    itemClassName?: string;
}> = ({ items, onChange, isEditing, renderItem, placeholder = 'Nhập nội dung...', itemClassName }) => {
    const safeItems = items || [];

    if (!isEditing) {
        if (safeItems.length === 0) return <p className="text-gray-400 text-sm italic">Chưa có nội dung.</p>;
        return (
            <div className="space-y-2">
                {safeItems.map((item, idx) => renderItem ? renderItem(item, idx) : (
                    <div key={idx} className={itemClassName || "flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300"}>
                        <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                        <span dangerouslySetInnerHTML={{ __html: item.replace(/^([^:]+):/, '<b>$1:</b>') }}></span>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {safeItems.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 group">
                    <textarea
                        value={item}
                        onChange={(e) => {
                            const newItems = [...safeItems];
                            newItems[idx] = e.target.value;
                            onChange(newItems);
                        }}
                        rows={1}
                        placeholder={placeholder}
                        className="flex-1 px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-300 focus:border-blue-400 resize-none transition-all"
                        style={{ minHeight: '38px' }}
                        onInput={(e) => {
                            const target = e.target as HTMLTextAreaElement;
                            target.style.height = 'auto';
                            target.style.height = target.scrollHeight + 'px';
                        }}
                    />
                    <button
                        onClick={() => {
                            const newItems = safeItems.filter((_, i) => i !== idx);
                            onChange(newItems);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0 mt-1"
                        title="Xóa"
                    >
                        <TrashIcon className="h-4 w-4" />
                    </button>
                </div>
            ))}
            <button
                onClick={() => onChange([...safeItems, ''])}
                className="flex items-center gap-1.5 text-xs font-medium text-blue-500 hover:text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
            >
                <PlusIcon className="h-3.5 w-3.5" /> Thêm dòng
            </button>
        </div>
    );
};

// ─── Editable Text Field (single line / paragraph) ──────────────────────────
const EditableText: React.FC<{
    value: string;
    onChange: (val: string) => void;
    isEditing: boolean;
    className?: string;
    as?: 'span' | 'p';
}> = ({ value, onChange, isEditing, className = '', as = 'span' }) => {
    if (!isEditing) {
        const Tag = as;
        return <Tag className={className}>{value}</Tag>;
    }
    return (
        <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            className={`px-2 py-1 border border-blue-200 rounded-lg text-sm bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-300 w-full ${className}`}
        />
    );
};

// ─── Main Component ──────────────────────────────────────────────────────────

interface PoliciesProps {
    setActivePage?: (page: Page) => void;
}

const Policies: React.FC<PoliciesProps> = ({ setActivePage }) => {
    const { user, checkPermission } = useAuth();
    const { surchargeRates, setSurchargeRates, salaryRules, studioInfo, payrollSettings, teams: teamConfigs } = useSettings();

    // Merge API policy with defaults
    const defaultPolicy = initialSurchargeRates.personnelPolicy;
    const apiPolicy = surchargeRates.personnelPolicy;
    const policyConfig = useMemo(() => {
        if (!apiPolicy || !apiPolicy.teams || Object.keys(apiPolicy.teams).length === 0) {
            return defaultPolicy;
        }
        return {
            ...defaultPolicy,
            ...apiPolicy,
            teams: {
                ...defaultPolicy.teams,
                ...apiPolicy.teams,
            }
        };
    }, [apiPolicy, defaultPolicy]);

    // ── Edit Mode State ──────────────────────────────────────────────────────
    const [isEditing, setIsEditing] = useState(false);
    const [editablePolicy, setEditablePolicy] = useState<PersonnelPolicyConfig | null>(null);

    const startEditing = useCallback(() => {
        setEditablePolicy(JSON.parse(JSON.stringify(policyConfig)));
        setIsEditing(true);
    }, [policyConfig]);

    const cancelEditing = () => {
        setEditablePolicy(null);
        setIsEditing(false);
    };

    const handleSave = () => {
        if (!editablePolicy) return;
        setSurchargeRates(prev => ({
            ...prev,
            personnelPolicy: editablePolicy,
        }));
        setIsEditing(false);
        setEditablePolicy(null);
    };

    // The "active" config for display: when editing use editablePolicy, otherwise policyConfig
    const displayPolicy = isEditing && editablePolicy ? editablePolicy : policyConfig;

    // Helper to update a field of the editablePolicy
    const updateField = (path: string, value: any) => {
        if (!editablePolicy) return;
        const keys = path.split('.');
        const newPolicy = JSON.parse(JSON.stringify(editablePolicy));
        let ref: any = newPolicy;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!ref[keys[i]]) ref[keys[i]] = {};
            ref = ref[keys[i]];
        }
        ref[keys[keys.length - 1]] = value;
        setEditablePolicy(newPolicy);
    };

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isFreelancer = user?.title === 'Freelancer';

    // Determine available tabs
    const availableTabs = useMemo(() => {
        if (!displayPolicy?.teams) return [];
        const allTeams = Object.keys(displayPolicy.teams) as Team[];
        if (isDirector) return allTeams;
        if (!user) return [];
        if (user.team && allTeams.includes(user.team)) {
            return [user.team];
        }
        return allTeams;
    }, [user, isDirector, displayPolicy]);

    const [activeTeamTab, setActiveTeamTab] = useState<string>('');
    const [activeRankId, setActiveRankId] = useState<string | null>(null); // null = default/base

    useEffect(() => {
        if (availableTabs.length > 0 && !activeTeamTab) {
            setActiveTeamTab(availableTabs[0]);
        }
    }, [availableTabs, activeTeamTab]);

    // Rank system data
    const staffRanks = useMemo(() => (salaryRules?.staffRanks || []).sort((a, b) => a.order - b.order), [salaryRules?.staffRanks]);
    const rankOverrides = salaryRules?.rankSalaryOverrides || {};

    // DYNAMIC POLICY GENERATION - merge live salary data for DISPLAY ONLY
    const teamPolicy = useMemo(() => {
        if (!activeTeamTab || !displayPolicy?.teams) return null;
        let policy = { ...displayPolicy.teams[activeTeamTab as Team] };
        if (!policy) return null;
        policy = JSON.parse(JSON.stringify(policy));

        const formatMoney = (amount: number) => amount.toLocaleString('vi-VN') + 'đ';

        // Only apply salary overrides in VIEW mode (not editing)
        if (salaryRules && !isEditing) {
            const feedbackBonus = salaryRules?.bonuses?.fiveStarRating?.amount || 50000;
            const feedbackCondition = salaryRules?.bonuses?.fiveStarRating?.condition ? ` (${salaryRules.bonuses.fiveStarRating.condition})` : " (Chỉ áp dụng Cưới Studio)";

            if (activeTeamTab === 'Lễ Tân') {
                if (policy.kpiBonus) {
                    policy.kpiBonus = policy.kpiBonus.map(line => {
                        if (line.includes('Thưởng Feedback')) {
                            return `Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.`;
                        }
                        if (line.includes('Thưởng Upsale')) {
                            const rentalRate = salaryRules.upsell?.extraRental?.reception || 0;
                            const printRate = salaryRules.upsell?.printProduct?.reception || 0;
                            return `Thưởng Upsale: Nhận ${rentalRate}% giá trị thuê thêm (Vest, Váy) và ${printRate}% in ấn phẩm.`;
                        }
                        return line;
                    });
                }
            }

            if (activeTeamTab === 'Photo') {
                if (policy.kpiBonus) {
                    const printRate = salaryRules.upsell?.printProduct?.photo || 0;
                    policy.kpiBonus = policy.kpiBonus.filter(l => !l.includes('Tiến độ') && !l.includes('Chất lượng') && !l.includes('Viral'));
                    if (!policy.kpiBonus.some(l => l.includes('Thưởng Feedback'))) {
                        policy.kpiBonus.push(`Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.`);
                    } else {
                        policy.kpiBonus = policy.kpiBonus.map(l => l.includes('Thưởng Feedback') ? `Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.` : l);
                    }
                    if (!policy.kpiBonus.some(l => l.includes('Thưởng Upsale'))) {
                        policy.kpiBonus.push(`Thưởng Upsale: Nhận ${printRate}% giá trị in ấn phẩm (Ảnh, Album).`);
                    } else {
                        policy.kpiBonus = policy.kpiBonus.map(l => l.includes('Thưởng Upsale') ? `Thưởng Upsale: Nhận ${printRate}% giá trị in ấn phẩm (Ảnh, Album).` : l);
                    }
                }
            }

            if (activeTeamTab === 'Makeup') {
                if (policy.kpiBonus) {
                    policy.kpiBonus = policy.kpiBonus.filter(l => !l.includes('Upsell') && !l.includes('làm thêm') && !l.includes('Khách hàng yêu thích'));
                    if (!policy.kpiBonus.some(l => l.includes('Feedback'))) {
                        policy.kpiBonus.push(`Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.`);
                    } else {
                        policy.kpiBonus = policy.kpiBonus.map(l => l.includes('Feedback') ? `Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.` : l);
                    }
                }
            }

            if (activeTeamTab === 'Sale') {
                if (policy.kpiBonus) {
                    if (!policy.kpiBonus.some(l => l.includes('Feedback'))) {
                        policy.kpiBonus.push(`Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.`);
                    } else {
                        policy.kpiBonus = policy.kpiBonus.map(l => l.includes('Feedback') ? `Thưởng Feedback: ${formatMoney(feedbackBonus)}/review 5 sao${feedbackCondition}.` : l);
                    }
                }
            }
        }

        return policy;
    }, [activeTeamTab, displayPolicy, salaryRules, isEditing]);

    // Navigate to salary settings
    const goToSalarySettings = () => {
        if (setActivePage) {
            cancelEditing();
            setActivePage('cai-dat-luong' as Page);
        }
    };

    // Helper for rendering App Regulation
    const renderAppRegulation = (rule: string, idx: number) => {
        if (rule.includes("QUY ĐỊNH BẮT BUỘC VỀ APP")) {
            const parts = rule.split(':');
            const title = parts[0];
            const content = parts.slice(1).join(':').trim();
            return (
                <div key={idx} className="mt-4 mb-4 p-4 bg-red-50 border border-red-100 rounded-xl relative overflow-hidden">
                    <ExclamationTriangleIcon className="absolute right-[-10px] top-[-10px] h-24 w-24 text-red-100 opacity-50 transform rotate-12" />
                    <h6 className="font-bold text-red-600 text-sm uppercase flex items-center gap-2 mb-2 relative z-10">
                        <ExclamationTriangleIcon className="h-5 w-5" /> {title}
                    </h6>
                    <p className="text-red-800 text-sm font-bold relative z-10 mb-2">{content}</p>
                </div>
            );
        }
        if (rule.trim().startsWith('-') && (rule.includes("Quên xác nhận") || rule.includes("Xác nhận sai"))) {
            return (
                <div key={idx} className="ml-4 mb-2 flex items-start gap-2 text-sm text-red-700 font-medium">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"></span>
                    <span>{rule.replace(/^- /, '')}</span>
                </div>
            );
        }
        return (
            <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                <span>{rule}</span>
            </li>
        );
    };

    return (
        <div className="max-w-7xl mx-auto space-y-10 animate-fade-in pb-20 pt-8">
            {/* Header Section */}
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-3xl font-bold text-gray-900 dark:text-white font-serif">Chính sách & Nội quy Studio</h3>
                    <p className="text-gray-500 mt-1">Cẩm nang quyền lợi và nghĩa vụ của thành viên <span className="text-[var(--color-accent-600)] font-bold">{studioInfo?.name || 'Studio'}</span></p>
                </div>

                {/* Edit / Save / Cancel Buttons */}
                {isDirector && (
                    <div className="flex items-center gap-2">
                        {isEditing ? (
                            <>
                                <button
                                    onClick={cancelEditing}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-xl text-sm font-bold hover:bg-gray-200 transition-colors border border-gray-200 dark:border-gray-600"
                                >
                                    <XMarkIcon className="h-4 w-4" />
                                    Hủy
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors shadow-sm"
                                >
                                    <CheckCircleIcon className="h-4 w-4" />
                                    Lưu thay đổi
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={startEditing}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl text-sm font-bold hover:bg-blue-100 dark:hover:bg-blue-800/50 transition-colors border border-blue-200 dark:border-blue-700 shadow-sm"
                            >
                                <PencilIcon className="h-4 w-4" />
                                Chỉnh sửa
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Editing mode banner */}
            {isEditing && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-2xl p-4 flex items-center gap-3">
                    <PencilIcon className="h-5 w-5 text-blue-500 shrink-0" />
                    <div>
                        <p className="text-sm font-bold text-blue-700 dark:text-blue-300">Chế độ chỉnh sửa</p>
                        <p className="text-xs text-blue-500 dark:text-blue-400">Bạn có thể sửa nội dung chữ. Các số liệu từ <b>Cài đặt Lương</b> được đánh dấu <LockClosedIcon className="h-3 w-3 inline" /> không thể sửa tại đây.</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                {/* LEFT COLUMN: Profile & General Rules */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Personal Info Card */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                        <div className="bg-blue-600 p-4 flex items-center gap-3">
                            <div className="p-1.5 bg-white/20 rounded-lg">
                                <UserGroupIcon className="h-5 w-5 text-white" />
                            </div>
                            <h4 className="font-bold text-white uppercase text-sm tracking-wide">Hồ sơ thành viên</h4>
                        </div>

                        <div className="p-6">
                            <div className="flex flex-col items-center text-center mb-8">
                                <div className="relative">
                                    <img src={user.avatarUrl} alt={user.name} className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md mb-3" />
                                </div>
                                <h5 className="font-bold text-xl text-gray-800 dark:text-white mb-1">{user.name}</h5>
                                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
                                    {user.title}
                                </span>
                                <span className="text-sm text-gray-500">Bộ phận: {user.team}</span>
                            </div>

                            {!isFreelancer && (
                                <div className="space-y-4 pt-6 border-t border-gray-100 dark:border-gray-700">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Chế độ đãi ngộ</p>
                                    <div className="space-y-1">
                                        <div className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-gray-700 last:border-0">
                                            <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">Lương cứng:</span>
                                            <span className="font-bold text-gray-900 dark:text-white">{user.salary.base.toLocaleString()} đ</span>
                                        </div>
                                        <div className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-gray-700 last:border-0">
                                            <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">Phụ cấp cố định:</span>
                                            <span className="font-bold text-gray-900 dark:text-white">{user.salary.allowance.toLocaleString()} đ</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* General Rules */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
                        <SectionHeader
                            icon={<ShieldCheckIcon className="h-5 w-5 text-gray-700" />}
                            title="Nội quy chung (Toàn Studio)"
                            colorClass="bg-gray-100 dark:bg-gray-700"
                        />
                        <div className="space-y-3 mt-4">
                            <EditableList
                                items={displayPolicy.generalRules || []}
                                onChange={(items) => updateField('generalRules', items)}
                                isEditing={isEditing}
                                renderItem={(rule, idx) => (
                                    <div key={idx} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                                        <CheckCircleIcon className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                                        <span dangerouslySetInnerHTML={{ __html: rule.replace(/^([^:]+):/, '<b>$1:</b>') }}></span>
                                    </div>
                                )}
                                placeholder="Nhập nội quy..."
                            />
                        </div>
                    </div>

                    {/* Image Usage Rules - Pink Box */}
                    <div className="bg-pink-50 dark:bg-pink-900/20 rounded-2xl border border-pink-100 dark:border-pink-900/30 p-6">
                        <h5 className="font-bold text-pink-600 dark:text-pink-400 text-sm mb-3 flex items-center gap-2 uppercase">
                            <ExclamationTriangleIcon className="h-4 w-4" /> Quy định sử dụng hình ảnh:
                        </h5>
                        <EditableList
                            items={displayPolicy.imageUsageRules || []}
                            onChange={(items) => updateField('imageUsageRules', items)}
                            isEditing={isEditing}
                            renderItem={(rule, idx) => (
                                <p key={idx} className="text-xs text-pink-800 dark:text-pink-300 font-medium pl-2 border-l-2 border-pink-300">
                                    {rule}
                                </p>
                            )}
                            placeholder="Nhập quy định..."
                        />
                    </div>

                    {/* Culture & Leave */}
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 p-6">
                        <h5 className="font-bold text-gray-700 mb-3 text-sm flex items-center gap-2 uppercase">
                            <HeartIcon className="h-4 w-4 text-rose-500" /> Văn hóa doanh nghiệp:
                        </h5>
                        <EditableList
                            items={displayPolicy.cultureRules || []}
                            onChange={(items) => updateField('cultureRules', items)}
                            isEditing={isEditing}
                            renderItem={(rule, idx) => <li key={idx} className="text-sm text-gray-600 list-disc ml-4">{rule}</li>}
                            placeholder="Nhập giá trị văn hóa..."
                        />

                        {/* Leave policy - Dynamic from salaryRules */}
                        <div className="mt-4 pt-4 border-t border-gray-100">
                            <div className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-2">
                                <CheckCircleIcon className="h-5 w-5 text-green-500" />
                                <span>Chế độ nghỉ phép:</span>
                            </div>
                            <div className="bg-green-50 dark:bg-green-900/10 rounded-xl p-4 border border-green-100 dark:border-green-800">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm text-gray-700 dark:text-gray-300">
                                            Số ngày nghỉ có lương: <b className="text-green-600 text-lg">{salaryRules?.bonuses?.attendance?.maxLeaveDays ?? 2}</b> ngày/tháng
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Nghỉ vượt quá <b>{salaryRules?.bonuses?.attendance?.maxLeaveDays ?? 2}</b> ngày sẽ bị trừ lương theo ngày công (Lương cơ bản ÷ {salaryRules?.standardWorkingDays || 26} ngày).
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1 italic">
                                            Số ngày nghỉ được tính từ hệ thống phê duyệt. Không nghỉ phép vào T7, CN.
                                        </p>
                                    </div>
                                    {isEditing && (
                                        <button
                                            onClick={goToSalarySettings}
                                            className="shrink-0 ml-3 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                                        >
                                            <Cog6ToothIcon className="h-3.5 w-3.5" /> Chỉnh sửa
                                        </button>
                                    )}
                                </div>
                            </div>
                            {/* Additional leave policy text */}
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={editablePolicy?.leavePolicy || ''}
                                    onChange={(e) => updateField('leavePolicy', e.target.value)}
                                    className="mt-2 w-full px-2 py-1 border border-gray-200 rounded-lg text-sm font-normal bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-300"
                                    placeholder="Ghi chú thêm về chính sách nghỉ..."
                                />
                            ) : (
                                <p className="mt-2 text-xs text-gray-500 italic">
                                    Nghỉ {salaryRules?.bonuses?.attendance?.maxLeaveDays ?? 2} ngày/tháng (Có lương). Không nghỉ T7, CN.
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN: Team Specifics */}
                <div className="lg:col-span-8 space-y-6">

                    {/* Team Tabs Selector */}
                    {availableTabs.length > 1 && (
                        <div className="flex justify-end">
                            <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                                {availableTabs.map((team) => (
                                    <button
                                        key={team}
                                        onClick={() => setActiveTeamTab(team)}
                                        className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${activeTeamTab === team
                                            ? 'bg-white dark:bg-gray-700 text-gray-800 shadow-sm'
                                            : 'text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        {team}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {teamPolicy ? (
                        <>
                            {/* Responsibilities Card */}
                            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="p-2 bg-red-50 rounded-full">
                                        <ShieldCheckIcon className="h-6 w-6 text-red-500" />
                                    </div>
                                    <h4 className="font-bold text-gray-900 dark:text-white text-lg">Nhiệm vụ & Trách nhiệm bộ phận {activeTeamTab}</h4>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Customer Responsibilities */}
                                    <div className="bg-red-50/50 dark:bg-red-900/10 rounded-2xl p-6 border border-red-100 dark:border-red-900/30 h-full">
                                        <h5 className="font-bold text-red-500 dark:text-red-400 text-sm mb-5 flex items-center gap-2 uppercase tracking-wide">
                                            <HeartIcon className="h-4 w-4" /> Với Khách Hàng
                                        </h5>
                                        <EditableList
                                            items={isEditing
                                                ? (editablePolicy?.teams?.[activeTeamTab as Team]?.responsibilities?.customer || [])
                                                : (teamPolicy.responsibilities?.customer || [])
                                            }
                                            onChange={(items) => updateField(`teams.${activeTeamTab}.responsibilities.customer`, items)}
                                            isEditing={isEditing}
                                            renderItem={(r, idx) => (
                                                <div key={idx} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                                                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 shrink-0"></span>
                                                    <span className="leading-relaxed" dangerouslySetInnerHTML={{ __html: r.replace(/^([^:]+):/, '<b>$1:</b>') }}></span>
                                                </div>
                                            )}
                                            placeholder="Nhập trách nhiệm với khách hàng..."
                                        />
                                    </div>

                                    {/* Studio Responsibilities */}
                                    <div className="bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl p-6 border border-blue-100 dark:border-blue-900/30 h-full">
                                        <h5 className="font-bold text-blue-500 dark:text-blue-400 text-sm mb-5 flex items-center gap-2 uppercase tracking-wide">
                                            <ArchiveBoxIcon className="h-4 w-4" /> Với Studio & App
                                        </h5>
                                        <EditableList
                                            items={isEditing
                                                ? (editablePolicy?.teams?.[activeTeamTab as Team]?.responsibilities?.studio || [])
                                                : (teamPolicy.responsibilities?.studio || [])
                                            }
                                            onChange={(items) => updateField(`teams.${activeTeamTab}.responsibilities.studio`, items)}
                                            isEditing={isEditing}
                                            renderItem={(r, idx) => (
                                                <div key={idx} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                                                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0"></span>
                                                    <span className="leading-relaxed" dangerouslySetInnerHTML={{ __html: r.replace(/^([^:]+):/, '<b>$1:</b>') }}></span>
                                                </div>
                                            )}
                                            placeholder="Nhập trách nhiệm với Studio..."
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Salary & KPI Section */}
                            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
                                <SectionHeader
                                    icon={<CurrencyDollarIcon className="h-6 w-6 text-green-600" />}
                                    title="Chế độ Lương & Thưởng đặc thù"
                                    colorClass="bg-green-50 dark:bg-green-900/20"
                                />

                                {/* Specific Rules - EDITABLE */}
                                <div className="mt-6">
                                    <EditableList
                                        items={isEditing
                                            ? (editablePolicy?.teams?.[activeTeamTab as Team]?.specificRules || [])
                                            : (teamPolicy.specificRules || [])
                                        }
                                        onChange={(items) => updateField(`teams.${activeTeamTab}.specificRules`, items)}
                                        isEditing={isEditing}
                                        renderItem={(rule, idx) => renderAppRegulation(rule, idx)}
                                        placeholder="Nhập quy định..."
                                    />
                                </div>

                                {/* ═══════════ COMPREHENSIVE SALARY DATA FROM salaryRules ═══════════ */}
                                <div className="mt-8 pt-8 border-t border-gray-100 space-y-6 relative">
                                    <SalaryLockOverlay isEditing={isEditing} onNavigate={goToSalarySettings} />

                                    {/* ── Row 1: General Salary Info Cards ── */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3 border border-blue-100 dark:border-blue-800 text-center">
                                            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-1">Kỳ hạn lương</p>
                                            <p className="text-sm font-bold text-gray-800 dark:text-white">
                                                Ngày {payrollSettings.paymentDay}
                                            </p>
                                            <p className="text-[10px] text-gray-500 mt-0.5">
                                                Chốt {payrollSettings.closingDay === 0 ? 'cuối tháng' : `ngày ${payrollSettings.closingDay}`}
                                            </p>
                                        </div>
                                        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 border border-green-100 dark:border-green-800 text-center">
                                            <p className="text-[10px] font-bold text-green-500 uppercase tracking-wider mb-1">Công chuẩn</p>
                                            <p className="text-sm font-bold text-gray-800 dark:text-white">
                                                {salaryRules?.standardWorkingDays || 26} ngày
                                            </p>
                                            <p className="text-[10px] text-gray-500 mt-0.5">/tháng</p>
                                        </div>
                                        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3 border border-purple-100 dark:border-purple-800 text-center">
                                            <p className="text-[10px] font-bold text-purple-500 uppercase tracking-wider mb-1">OT Rate</p>
                                            <p className="text-sm font-bold text-gray-800 dark:text-white">
                                                {(salaryRules?.otRate || 0).toLocaleString('vi-VN')}đ
                                            </p>
                                            <p className="text-[10px] text-gray-500 mt-0.5">/giờ làm thêm</p>
                                        </div>
                                        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-3 border border-amber-100 dark:border-amber-800 text-center">
                                            <p className="text-[10px] font-bold text-amber-500 uppercase tracking-wider mb-1">Nghỉ có lương</p>
                                            <p className="text-sm font-bold text-gray-800 dark:text-white">
                                                {salaryRules?.bonuses?.attendance?.maxLeaveDays ?? 2} ngày
                                            </p>
                                            <p className="text-[10px] text-gray-500 mt-0.5">/tháng (từ phê duyệt)</p>
                                        </div>
                                    </div>

                                    {/* ── Row 2: Rank Tabs + Per-Team Salary Table ── */}
                                    {(() => {
                                        const teamKey = activeTeamTab === 'Sale' ? 'sale' : activeTeamTab === 'Lễ Tân' ? 'reception' : null;
                                        const isProductTeam = activeTeamTab === 'Photo' || activeTeamTab === 'Makeup';

                                        const phaseLabel = (phase?: string) => {
                                            const map: Record<string, string> = {
                                                'contract_signing': 'Ký HĐ',
                                                'after_deposit': 'Sau cọc',
                                                'after_shoot': 'Ngày chụp',
                                                'after_concept': 'Sau concept',
                                                'engagement_return': 'Trả ảnh ĂH',
                                                'wedding_return': 'Trả ảnh cưới',
                                                'after_delivery': 'Hoàn thành HĐ',
                                            };
                                            return phase ? map[phase] || phase : '—';
                                        };

                                        // Commission config badges from team config
                                        const currentTeamConfig = teamConfigs.find(t => t.name === activeTeamTab || t.id === activeTeamTab.toLowerCase());
                                        const percentBasis = currentTeamConfig?.config?.percentBasis || [];
                                        const basisLabels: Record<string, string> = {
                                            'total_contract': 'Tổng Giá trị Hợp đồng',
                                            'combo_price': 'Giá Gói chụp (Combo)',
                                            'incurred_costume': 'Phát sinh Trang phục',
                                            'incurred_print': 'Phát sinh Ảnh in',
                                        };

                                        // Get effective salary data for a given rank
                                        const getEffectiveRules = (rankId: string | null) => {
                                            if (!rankId) {
                                                // Base/default rules
                                                return {
                                                    sale: salaryRules?.sale || [],
                                                    reception: salaryRules?.reception || [],
                                                    photo: salaryRules?.photo || {},
                                                    makeup: salaryRules?.makeup || {},
                                                };
                                            }
                                            const ov = rankOverrides[rankId] || {};
                                            // Merge: for sale/reception arrays, overlay rank overrides per category
                                            const mergeListRules = (baseList: any[], ovList: any[]) => {
                                                if (!ovList || ovList.length === 0) return baseList;
                                                return baseList.map(baseRule => {
                                                    const rankRule = ovList.find((r: any) => r.category === baseRule.category);
                                                    if (!rankRule) return baseRule;
                                                    // Merge: rank override takes precedence
                                                    return {
                                                        ...baseRule,
                                                        ...rankRule,
                                                        // For percent rules, use rank's if defined
                                                        value: rankRule.percentRules?.[0]?.percent ?? rankRule.value ?? baseRule.value,
                                                        percentRules: rankRule.percentRules || baseRule.percentRules,
                                                    };
                                                });
                                            };
                                            // Merge: for photo/makeup records, overlay rank overrides per category
                                            const mergeRecordRules = (baseRecord: any, ovRecord: any) => {
                                                if (!ovRecord || Object.keys(ovRecord).length === 0) return baseRecord;
                                                const merged = { ...baseRecord };
                                                for (const cat of Object.keys(ovRecord)) {
                                                    merged[cat] = { ...baseRecord[cat], ...ovRecord[cat] };
                                                }
                                                return merged;
                                            };
                                            return {
                                                sale: mergeListRules(salaryRules?.sale || [], ov.sale || []),
                                                reception: mergeListRules(salaryRules?.reception || [], ov.reception || []),
                                                photo: mergeRecordRules(salaryRules?.photo || {}, ov.photo || {}),
                                                makeup: mergeRecordRules(salaryRules?.makeup || {}, ov.makeup || {}),
                                            };
                                        };

                                        const effectiveRules = getEffectiveRules(activeRankId);
                                        const disabledCats = salaryRules?.disabledCategories || [];

                                        return (
                                            <div className="space-y-4">
                                                {/* Check if this team has product_ranked mode */}
                                                {(() => {
                                                    const teamHasRanked = currentTeamConfig?.titleConfigs && Object.values(currentTeamConfig.titleConfigs).some(
                                                        (tc: any) => tc?.salaryModes?.includes('product_ranked')
                                                    );
                                                    return teamHasRanked;
                                                })() && staffRanks.length > 0 && (
                                                        <div>
                                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Cấp bậc</p>
                                                            <div className="flex flex-wrap gap-1.5">
                                                                <button
                                                                    onClick={() => setActiveRankId(null)}
                                                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${activeRankId === null
                                                                        ? 'bg-gray-800 text-white border-gray-800 shadow-sm'
                                                                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                                                                        }`}
                                                                >
                                                                    Mặc định
                                                                </button>
                                                                {staffRanks.map(rank => (
                                                                    <button
                                                                        key={rank.id}
                                                                        onClick={() => setActiveRankId(rank.id)}
                                                                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 ${activeRankId === rank.id
                                                                            ? 'text-white shadow-sm'
                                                                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                                                                            }`}
                                                                        style={activeRankId === rank.id ? { backgroundColor: rank.color || '#3B82F6', borderColor: rank.color || '#3B82F6' } : {}}
                                                                    >
                                                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: rank.color || '#3B82F6' }} />
                                                                        {rank.name}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                {/* Commission Config badges (Sale/Reception) */}
                                                {teamKey && percentBasis.length > 0 && (
                                                    <div>
                                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Cấu hình tính % hoa hồng</p>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {percentBasis.map((basis: string) => (
                                                                <span key={basis} className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                                                    {basisLabels[basis] || basis}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* SALE / RECEPTION table */}
                                                {teamKey && (() => {
                                                    const rules = effectiveRules[teamKey as 'sale' | 'reception'] || [];
                                                    const filteredRules = Array.isArray(rules) ? rules.filter((r: any) => !disabledCats.includes(r.category)) : [];
                                                    if (filteredRules.length === 0) return null;
                                                    return (
                                                        <div>
                                                            <h6 className="font-bold text-gray-700 text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                                                                <CurrencyDollarIcon className="h-4 w-4 text-green-500" />
                                                                Bảng hoa hồng {activeTeamTab} theo gói dịch vụ
                                                                {activeRankId && <span className="text-[10px] font-normal text-indigo-500 ml-1">(Bậc: {staffRanks.find(r => r.id === activeRankId)?.name})</span>}
                                                            </h6>
                                                            <div className="border border-green-200 dark:border-green-800 rounded-xl overflow-hidden">
                                                                <div className="grid grid-cols-12 bg-green-50 dark:bg-green-900/30 px-3 py-2 font-bold text-[11px] text-green-800 dark:text-green-300 border-b border-green-200">
                                                                    <div className="col-span-4">Gói dịch vụ</div>
                                                                    <div className="col-span-2 text-center">Loại</div>
                                                                    <div className="col-span-3 text-center">Giá trị</div>
                                                                    <div className="col-span-3 text-center">Thời điểm nhận</div>
                                                                </div>
                                                                {filteredRules.map((rule: any, rIdx: number) => (
                                                                    <div key={rIdx} className="grid grid-cols-12 px-3 py-2.5 text-sm border-b border-green-50 dark:border-green-900/20 last:border-0 bg-white dark:bg-gray-800 hover:bg-green-50/50 transition-colors items-center">
                                                                        <div className="col-span-4 font-medium text-gray-700 dark:text-gray-300 text-xs">{rule.category}</div>
                                                                        <div className="col-span-2 text-center">
                                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${rule.type === 'percent' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                                                                {rule.type === 'percent' ? '%' : 'VNĐ'}
                                                                            </span>
                                                                        </div>
                                                                        <div className="col-span-3 text-center font-bold text-green-600 dark:text-green-400">
                                                                            {rule.type === 'percent' ? `${rule.value}%` : `${(rule.value || 0).toLocaleString('vi-VN')}đ`}
                                                                        </div>
                                                                        <div className="col-span-3 text-center text-[11px] text-gray-500">
                                                                            {rule.phases && rule.phases.length > 0 ? (
                                                                                <div className="space-y-0.5">
                                                                                    {rule.phases.map((p: any, pIdx: number) => (
                                                                                        <div key={pIdx}>{p.value}% - {phaseLabel(p.phase)}</div>
                                                                                    ))}
                                                                                </div>
                                                                            ) : phaseLabel(rule.paymentPhase)}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    );
                                                })()}

                                                {/* PHOTO / MAKEUP table */}
                                                {isProductTeam && (() => {
                                                    const isPhoto = activeTeamTab === 'Photo';
                                                    const rates = isPhoto ? effectiveRules.photo : effectiveRules.makeup;
                                                    if (!rates || Object.keys(rates).length === 0) return null;
                                                    const entries = Object.entries(rates).filter(([cat]) => !disabledCats.includes(cat as any));
                                                    if (entries.length === 0) return null;

                                                    return (
                                                        <div>
                                                            <h6 className="font-bold text-gray-700 text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                                                                <CurrencyDollarIcon className="h-4 w-4 text-green-500" />
                                                                Bảng lương sản phẩm {activeTeamTab} theo gói
                                                                {activeRankId && <span className="text-[10px] font-normal text-indigo-500 ml-1">(Bậc: {staffRanks.find(r => r.id === activeRankId)?.name})</span>}
                                                            </h6>
                                                            <div className="border border-green-200 dark:border-green-800 rounded-xl overflow-hidden">
                                                                <div className={`grid grid-cols-3 bg-green-50 dark:bg-green-900/30 px-3 py-2 font-bold text-[11px] text-green-800 dark:text-green-300 border-b border-green-200`}>
                                                                    <div>Hạng mục</div>
                                                                    {isPhoto ? (
                                                                        <><div className="text-right">/ Concept</div><div className="text-right">/ Ảnh sửa</div></>
                                                                    ) : (
                                                                        <><div className="text-right">Concept đầu</div><div className="text-right">Concept tiếp</div></>
                                                                    )}
                                                                </div>
                                                                {entries.map(([category, rule]: [string, any], rIdx: number) => (
                                                                    <React.Fragment key={rIdx}>
                                                                        <div className="grid grid-cols-3 px-3 py-2.5 text-sm border-b border-green-50 dark:border-green-900/20 last:border-0 bg-white dark:bg-gray-800 hover:bg-green-50/50 transition-colors">
                                                                            <div className="font-medium text-gray-700 dark:text-gray-300 text-xs">{category}</div>
                                                                            {isPhoto ? (
                                                                                <>
                                                                                    <div className="text-right font-bold text-green-600">{(rule?.perConcept || 0).toLocaleString('vi-VN')}đ</div>
                                                                                    <div className="text-right font-bold text-green-600">{typeof rule?.perPhoto === 'number' ? rule.perPhoto.toLocaleString('vi-VN') : (rule?.perPhoto?.baseRate || 0).toLocaleString('vi-VN')}đ</div>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <div className="text-right font-bold text-green-600">{(rule?.studio?.firstConcept || 0).toLocaleString('vi-VN')}đ</div>
                                                                                    <div className="text-right font-bold text-green-600">{(rule?.studio?.nextConcept || 0).toLocaleString('vi-VN')}đ</div>
                                                                                </>
                                                                            )}
                                                                        </div>
                                                                        {!isPhoto && category === 'Gia đình' && (rule?.studio?.childFirstConcept || rule?.studio?.childNextConcept) ? (
                                                                            <div className="grid grid-cols-3 px-3 py-2 text-sm bg-pink-50/50 dark:bg-pink-900/10 border-b border-pink-100">
                                                                                <div className="text-xs text-pink-600 dark:text-pink-400 italic pl-4">↳ 👧 Con gái nhỏ</div>
                                                                                <div className="text-right font-bold text-pink-600 text-xs">{(rule?.studio?.childFirstConcept || 0).toLocaleString('vi-VN')}đ</div>
                                                                                <div className="text-right font-bold text-pink-600 text-xs">{(rule?.studio?.childNextConcept || 0).toLocaleString('vi-VN')}đ</div>
                                                                            </div>
                                                                        ) : null}
                                                                    </React.Fragment>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        );
                                    })()}

                                    {/* ── Row 3: Bonuses Cards ── */}
                                    <div>
                                        <h6 className="font-bold text-gray-700 text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                                            <TrophyIcon className="h-4 w-4 text-yellow-500" />
                                            Chế độ thưởng
                                        </h6>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {/* Attendance Bonus */}
                                            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10 rounded-xl p-4 border border-green-100 dark:border-green-800">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <CheckBadgeIcon className="h-4 w-4 text-green-500" />
                                                    <span className="font-bold text-green-700 dark:text-green-400 text-xs uppercase">Chuyên cần</span>
                                                </div>
                                                <p className="text-lg font-bold text-green-600">{(salaryRules?.bonuses?.attendance?.amount || 0).toLocaleString('vi-VN')}đ<span className="text-xs font-normal text-gray-500">/tháng</span></p>
                                                <p className="text-[11px] text-gray-500 mt-1">Đi làm đủ công, không vi phạm, nghỉ ≤ {salaryRules?.bonuses?.attendance?.maxLeaveDays ?? 2} ngày, không nghỉ T7/CN.</p>
                                            </div>

                                            {/* 5-Star Rating Bonus */}
                                            {salaryRules?.bonuses?.fiveStarRating && salaryRules.bonuses.fiveStarRating.amount > 0 && (
                                                <div className="bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-900/10 dark:to-amber-900/10 rounded-xl p-4 border border-yellow-100 dark:border-yellow-800">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <SparklesIcon className="h-4 w-4 text-yellow-500" />
                                                        <span className="font-bold text-yellow-700 dark:text-yellow-400 text-xs uppercase">Review 5 sao</span>
                                                    </div>
                                                    <p className="text-lg font-bold text-yellow-600">{(salaryRules.bonuses.fiveStarRating.amount).toLocaleString('vi-VN')}đ<span className="text-xs font-normal text-gray-500">/lượt</span></p>
                                                    <p className="text-[11px] text-gray-500 mt-1">{salaryRules.bonuses.fiveStarRating.condition || 'Chỉ áp dụng Cưới Studio'}</p>
                                                </div>
                                            )}

                                            {/* Excellent Staff Bonus */}
                                            {salaryRules?.bonuses?.excellentStaff > 0 && (
                                                <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-900/10 dark:to-blue-900/10 rounded-xl p-4 border border-indigo-100 dark:border-indigo-800">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <TrophyIcon className="h-4 w-4 text-indigo-500" />
                                                        <span className="font-bold text-indigo-700 dark:text-indigo-400 text-xs uppercase">NV Xuất sắc</span>
                                                    </div>
                                                    <p className="text-lg font-bold text-indigo-600">{(salaryRules.bonuses.excellentStaff).toLocaleString('vi-VN')}đ<span className="text-xs font-normal text-gray-500">/tháng</span></p>
                                                    <p className="text-[11px] text-gray-500 mt-1">Bình chọn hàng tháng.</p>
                                                </div>
                                            )}

                                            {/* KPI Bonus Tiers (Sale) */}
                                            {salaryRules?.bonuses?.kpi?.sale && salaryRules.bonuses.kpi.sale.length > 0 && (activeTeamTab === 'Sale' || activeTeamTab === 'Lễ Tân') && (
                                                <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/10 dark:to-red-900/10 rounded-xl p-4 border border-orange-100 dark:border-orange-800">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <TrophyIcon className="h-4 w-4 text-orange-500" />
                                                        <span className="font-bold text-orange-700 dark:text-orange-400 text-xs uppercase">KPI Hợp đồng</span>
                                                    </div>
                                                    <div className="space-y-1">
                                                        {[...salaryRules.bonuses.kpi.sale].sort((a, b) => a.threshold - b.threshold).map((tier, tIdx) => (
                                                            <div key={tIdx} className="flex justify-between items-center text-xs">
                                                                <span className="text-gray-600 dark:text-gray-400">≥ {tier.threshold} HĐ</span>
                                                                <span className="font-bold text-orange-600">{tier.amount.toLocaleString('vi-VN')}đ</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* ── Row 4: Upsell Info (if applicable) ── */}
                                    {(() => {
                                        const showUpsell = (activeTeamTab === 'Lễ Tân' || activeTeamTab === 'Photo') && salaryRules?.upsell;
                                        if (!showUpsell) return null;
                                        const rentalRate = salaryRules!.upsell?.extraRental?.reception || 0;
                                        const printReception = salaryRules!.upsell?.printProduct?.reception || 0;
                                        const printPhoto = salaryRules!.upsell?.printProduct?.photo || 0;
                                        const hasData = (activeTeamTab === 'Lễ Tân' && (rentalRate > 0 || printReception > 0)) || (activeTeamTab === 'Photo' && printPhoto > 0);
                                        if (!hasData) return null;
                                        return (
                                            <div className="bg-orange-50 dark:bg-orange-900/10 rounded-xl p-4 border border-orange-100 dark:border-orange-800">
                                                <h6 className="font-bold text-orange-700 dark:text-orange-400 text-xs uppercase tracking-widest mb-2 flex items-center gap-2">
                                                    <CurrencyDollarIcon className="h-4 w-4" /> Thưởng Upsell {activeTeamTab}
                                                </h6>
                                                <div className="space-y-1.5">
                                                    {activeTeamTab === 'Lễ Tân' && rentalRate > 0 && (
                                                        <p className="text-sm text-gray-700 dark:text-gray-300">
                                                            Thuê thêm trang phục: <b className="text-orange-600">{rentalRate}%</b> giá trị thuê
                                                        </p>
                                                    )}
                                                    {activeTeamTab === 'Lễ Tân' && printReception > 0 && (
                                                        <p className="text-sm text-gray-700 dark:text-gray-300">
                                                            Ấn phẩm in: <b className="text-orange-600">{printReception}%</b> giá trị ấn phẩm
                                                        </p>
                                                    )}
                                                    {activeTeamTab === 'Photo' && printPhoto > 0 && (
                                                        <p className="text-sm text-gray-700 dark:text-gray-300">
                                                            Ấn phẩm in: <b className="text-orange-600">{printPhoto}%</b> giá trị ấn phẩm
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* ═══════════ Commission Steps / KPI Bonus (Editable text) ═══════════ */}
                                <div className="mt-8 pt-6 border-t border-gray-100">
                                    <h6 className="font-bold text-gray-700 mb-4 text-xs uppercase tracking-widest">Chế độ riêng {activeTeamTab}</h6>

                                    {/* Commission Steps - EDITABLE text parts */}
                                    {teamPolicy.commissionSteps && teamPolicy.commissionSteps.length > 0 ? (
                                        <div>
                                            <h5 className="font-bold text-orange-500 text-sm mb-4">LỘ TRÌNH NHẬN HOA HỒNG ({(() => { const teamKey = activeTeamTab === 'Sale' ? 'sale' : activeTeamTab === 'Lễ Tân' ? 'reception' : ''; const rules = teamKey && salaryRules ? (salaryRules as any)[teamKey] : []; const firstRule = Array.isArray(rules) && rules.length > 0 ? rules[0] : null; return firstRule ? `${firstRule.value}%` : ''; })()}):</h5>
                                            <div className="space-y-4">
                                                {teamPolicy.commissionSteps.map((step) => (
                                                    <div key={step.step} className="flex gap-4 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                                                        <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-sm shrink-0">
                                                            {step.step}
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <span className="font-bold text-gray-800">{step.title}</span>
                                                                <span className="text-[10px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">{step.rewardLabel}</span>
                                                            </div>
                                                            <p className="text-xs text-gray-500">{step.description}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        // KPI Bonus List - EDITABLE
                                        <EditableList
                                            items={isEditing
                                                ? (editablePolicy?.teams?.[activeTeamTab as Team]?.kpiBonus || [])
                                                : (teamPolicy.kpiBonus || [])
                                            }
                                            onChange={(items) => updateField(`teams.${activeTeamTab}.kpiBonus`, items)}
                                            isEditing={isEditing}
                                            renderItem={(bonus, idx) => (
                                                <div key={idx} className="p-3 rounded-lg bg-orange-50 border border-orange-100 text-sm text-gray-700 relative pl-4">
                                                    <span className="absolute left-0 top-0 bottom-0 w-1 bg-orange-400 rounded-l-lg"></span>
                                                    {bonus}
                                                </div>
                                            )}
                                            placeholder="Nhập nội dung thưởng KPI..."
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Promotion Path */}
                            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
                                <SectionHeader
                                    icon={<AcademicCapIcon className="h-6 w-6 text-purple-600" />}
                                    title="Lộ trình thăng tiến & Phát triển"
                                    colorClass="bg-purple-50 dark:bg-purple-900/20"
                                />
                                <p className="text-gray-500 mb-6 mt-2 text-sm">Hệ thống đánh giá năng lực định kỳ mỗi 6 tháng để xem xét nâng bậc lương và chức danh:</p>

                                {isEditing ? (
                                    // Edit mode: editable promotion path
                                    <div className="space-y-4">
                                        {(editablePolicy?.promotionPath || []).map((step, idx) => {
                                            const dotColor = step.color === 'gray' ? 'bg-gray-300' : `bg-${step.color}-500`;
                                            return (
                                                <div key={idx} className="flex gap-4 items-start p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-600 group">
                                                    <div className={`w-6 h-6 rounded-full shrink-0 mt-2 ${dotColor}`}></div>
                                                    <div className="flex-1 space-y-2">
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <input
                                                                type="text"
                                                                value={step.level}
                                                                onChange={(e) => {
                                                                    const newPath = [...(editablePolicy?.promotionPath || [])];
                                                                    newPath[idx] = { ...newPath[idx], level: e.target.value };
                                                                    updateField('promotionPath', newPath);
                                                                }}
                                                                placeholder="Bậc"
                                                                className="px-2 py-1 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-300"
                                                            />
                                                            <input
                                                                type="text"
                                                                value={step.title}
                                                                onChange={(e) => {
                                                                    const newPath = [...(editablePolicy?.promotionPath || [])];
                                                                    newPath[idx] = { ...newPath[idx], title: e.target.value };
                                                                    updateField('promotionPath', newPath);
                                                                }}
                                                                placeholder="Chức danh"
                                                                className="col-span-2 px-2 py-1 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-300"
                                                            />
                                                        </div>
                                                        <textarea
                                                            value={step.description}
                                                            onChange={(e) => {
                                                                const newPath = [...(editablePolicy?.promotionPath || [])];
                                                                newPath[idx] = { ...newPath[idx], description: e.target.value };
                                                                updateField('promotionPath', newPath);
                                                            }}
                                                            placeholder="Mô tả..."
                                                            rows={2}
                                                            className="w-full px-2 py-1 border border-gray-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-300 resize-none"
                                                        />
                                                        <select
                                                            value={step.color}
                                                            onChange={(e) => {
                                                                const newPath = [...(editablePolicy?.promotionPath || [])];
                                                                newPath[idx] = { ...newPath[idx], color: e.target.value };
                                                                updateField('promotionPath', newPath);
                                                            }}
                                                            className="px-2 py-1 border border-gray-200 rounded-lg text-xs bg-white"
                                                        >
                                                            <option value="gray">Xám</option>
                                                            <option value="blue">Xanh dương</option>
                                                            <option value="purple">Tím</option>
                                                            <option value="orange">Cam</option>
                                                            <option value="red">Đỏ</option>
                                                        </select>
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            const newPath = (editablePolicy?.promotionPath || []).filter((_, i) => i !== idx);
                                                            updateField('promotionPath', newPath);
                                                        }}
                                                        className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                        <button
                                            onClick={() => {
                                                const newPath = [...(editablePolicy?.promotionPath || []), {
                                                    level: '', title: '', description: '', color: 'gray'
                                                }];
                                                updateField('promotionPath', newPath);
                                            }}
                                            className="flex items-center gap-1.5 text-xs font-medium text-blue-500 hover:text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
                                        >
                                            <PlusIcon className="h-3.5 w-3.5" /> Thêm cấp độ
                                        </button>
                                    </div>
                                ) : (
                                    // View mode: timeline display
                                    <div className="relative pl-4">
                                        <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-gray-100"></div>
                                        <div className="space-y-8">
                                            {(displayPolicy.promotionPath || []).map((step, idx) => {
                                                const dotColor = step.color === 'gray' ? 'bg-gray-300' : `bg-${step.color}-500`;
                                                return (
                                                    <div key={idx} className="relative flex gap-6 items-start">
                                                        <div className={`z-10 w-6 h-6 rounded-full border-4 border-white shadow-sm shrink-0 mt-1 ${dotColor}`}></div>
                                                        <div>
                                                            <h5 className={`font-bold ${step.color === 'gray' ? 'text-gray-400' : 'text-blue-900'} uppercase text-sm`}>
                                                                BẬC {step.level}: {step.title}
                                                            </h5>
                                                            <p className="text-xs text-gray-400 mt-1">{step.description}</p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                        </>
                    ) : (
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-3xl border border-dashed border-gray-300 dark:border-gray-700 p-12 text-center">
                            <InformationCircleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-500">Chọn bộ phận để xem chi tiết chính sách</p>
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
};

export default Policies;
