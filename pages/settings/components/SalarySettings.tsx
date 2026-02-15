import React, { useState, useEffect } from 'react';
import CurrencyInput from 'react-currency-input-field';
import { useSettings, usePersonnel } from '../../../contexts/AppContext';
import { COMBO_CATEGORIES, TEAM_TRANSLATIONS } from '../../../constants';
import { ComboCategory, SalaryRules, SalaryComponentConfig, PhotoSalaryRule, StaffRankConfig, TeamSalaryMode } from '../../../types';
import { numberToVietnameseText } from '../../../utils/textUtils';
import { XMarkIcon } from '@heroicons/react/24/outline';
import RankManagerModal from './RankManagerModal';

interface SalarySettingsProps {
    rules: SalaryRules;
    setRules: React.Dispatch<React.SetStateAction<SalaryRules>>;
    fixedCategory?: ComboCategory;
    onClose?: () => void;
}

type PersonnelGroup = 'staff' | 'freelancer' | 'apprentice' | 'director';

const inputClass = "block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-xs p-1.5 border";
const labelClass = "block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wide";
const helperTextClass = "text-[9px] text-gray-400 italic mt-0.5 leading-tight";

const MoneyInput = ({ value, onChange, placeholder = '', suffix = ' VNĐ', disabled = false }: { value: number, onChange: (val: number) => void, placeholder?: string, suffix?: string, disabled?: boolean }) => {
    const [localValue, setLocalValue] = React.useState<string | number>(value);

    // Sync from parent only when value changes and we are NOT focused (ideally).
    // checking document.activeElement is hard here.
    // Instead, rely on the fact that parent ONLY updates when we call onChange (which is now onBlur).
    React.useEffect(() => {
        setLocalValue(value);
    }, [value]);

    const handleValueChange = (val: string | undefined) => {
        setLocalValue(val ? val : '');
    };

    const handleBlur = () => {
        onChange(Number(localValue) || 0);
    };

    return (
        <div className="w-full">
            <CurrencyInput
                placeholder={placeholder}
                value={localValue}
                decimalsLimit={2}
                onValueChange={handleValueChange}
                onBlur={handleBlur}
                suffix={suffix === '%' ? '%' : ''}
                className={`${inputClass} ${disabled ? 'bg-gray-100' : ''}`}
                groupSeparator="."
                decimalSeparator=","
                disabled={disabled}
            />
            {suffix !== '%' && Number(localValue) > 0 && (
                <div className={helperTextClass}>
                    {numberToVietnameseText(Number(localValue))}
                </div>
            )}
        </div>
    );
};

// --- Helper to safely get nested rules ---
const getSafeRules = (currentRules: SalaryRules) => {
    return {
        ...currentRules,
        freelancer: {
            ...currentRules.freelancer,
            dailyWage: currentRules.freelancer?.dailyWage || 0,
            mealAllowance: currentRules.freelancer?.mealAllowance || 0,
            kpi: currentRules.freelancer?.kpi || [],
            reception: currentRules.freelancer?.reception || [],
            sale: currentRules.freelancer?.sale || [],
            photo: currentRules.freelancer?.photo || {},
            makeup: currentRules.freelancer?.makeup || {},
            upsell: currentRules.freelancer?.upsell || { printProduct: { photo: 0, reception: 0 }, extraRental: { reception: 0 } },
            customTeams: currentRules.freelancer?.customTeams || {}
        },
        apprentice: {
            ...currentRules.apprentice,
            productSalaryRate: currentRules.apprentice?.productSalaryRate || 0,
            bonusRate: currentRules.apprentice?.bonusRate || 0,
            reception: currentRules.apprentice?.reception || [],
            sale: currentRules.apprentice?.sale || [],
            photo: currentRules.apprentice?.photo || {},
            makeup: currentRules.apprentice?.makeup || {},
            upsell: currentRules.apprentice?.upsell || { printProduct: { photo: 0, reception: 0 }, extraRental: { reception: 0 } },
            customTeams: currentRules.apprentice?.customTeams || {}
        },
        director: {
            ...currentRules.director,
            reception: currentRules.director?.reception || [],
            sale: currentRules.director?.sale || [],
            photo: currentRules.director?.photo || {},
            makeup: currentRules.director?.makeup || {},
            upsell: currentRules.director?.upsell || { printProduct: { photo: 0, reception: 0 }, extraRental: { reception: 0 } },
            customTeams: currentRules.director?.customTeams || {}
        },
        upsell: currentRules.upsell || { printProduct: { photo: 0, reception: 0 }, extraRental: { reception: 0 } },
        enabledSalaryTeams: currentRules.enabledSalaryTeams || ['Sale', 'Lễ Tân', 'Photo', 'Makeup'],
        customTeams: currentRules.customTeams || {}
    };
};

const SalarySettings: React.FC<SalarySettingsProps> = ({ rules, setRules, fixedCategory, onClose }) => {
    const { serviceCategories, teams, setTeams } = useSettings();
    const { staffList } = usePersonnel();
    const [activeTab, setActiveTab] = useState<ComboCategory>(fixedCategory || serviceCategories[0] || 'Cưới Studio');
    const [activeGroup, setActiveGroup] = useState<PersonnelGroup>('staff');
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
    const staffRanks: StaffRankConfig[] = (rules.staffRanks || []).sort((a, b) => a.order - b.order);
    const [showRankOverrides, setShowRankOverrides] = useState(false);
    const [showRankManager, setShowRankManager] = useState(false);

    // Helper: map activeGroup to the title name used in team titleConfigs
    const GROUP_TO_TITLE: Record<PersonnelGroup, string> = {
        staff: 'Nhân viên',
        freelancer: 'Freelancer',
        apprentice: 'Học viên',
        director: 'Giám Đốc',
    };

    // Get the salary modes for a specific team + current personnel group from TeamManager config
    const getTeamModesForGroup = (teamName: string): TeamSalaryMode[] => {
        const teamKey = teamName.toLowerCase() === 'sale' ? 'sale' : teamName.toLowerCase() === 'lễ tân' || teamName.toLowerCase() === 'reception' ? 'reception' : teamName.toLowerCase();
        const team = teams.find(t => t.id === teamKey || t.name.toLowerCase() === teamKey);
        if (!team) return [];
        const currentTitle = GROUP_TO_TITLE[activeGroup]; // e.g. 'Nhân viên', 'Freelancer', etc.
        const titleConfig = team.titleConfigs?.[currentTitle];
        if (titleConfig) return titleConfig.salaryModes || [];
        return team.salaryModes || []; // fallback to team-level modes
    };

    // Check if rank UI should show — based on TeamManager's 'product_ranked' mode for this team+group
    const isRankedForTeam = (teamName: string): boolean => {
        if (staffRanks.length === 0) return false;
        const modes = getTeamModesForGroup(teamName);
        return modes.includes('product_ranked');
    };

    // Check if percent/commission config should show for this team+group
    const hasPercentForTeam = (teamName: string): boolean => {
        const modes = getTeamModesForGroup(teamName);
        return modes.includes('commission') || modes.includes('percent');
    };

    const handleUpdateRanks = (newRanks: StaffRankConfig[]) => {
        setRules(prev => ({ ...prev, staffRanks: newRanks }));
    };

    // --- Rank Override Helpers ---
    const updateRankPhotoRule = (rankId: string, category: ComboCategory, field: string, value: any) => {
        setRules(prev => {
            const overrides = { ...prev.rankSalaryOverrides };
            if (!overrides[rankId]) overrides[rankId] = {};
            if (!overrides[rankId].photo) overrides[rankId].photo = {};
            const existing = (overrides[rankId].photo as any)[category] || {};
            (overrides[rankId].photo as any)[category] = { ...existing, [field]: value };
            return { ...prev, rankSalaryOverrides: overrides };
        });
    };

    const updateRankMakeupRule = (rankId: string, category: ComboCategory, field: string, value: any) => {
        setRules(prev => {
            const overrides = { ...prev.rankSalaryOverrides };
            if (!overrides[rankId]) overrides[rankId] = {};
            if (!overrides[rankId].makeup) overrides[rankId].makeup = {};
            const existing = (overrides[rankId].makeup as any)?.[category] || {};
            if (field.includes('.')) {
                const [parent, child] = field.split('.');
                (overrides[rankId].makeup as any)[category] = {
                    ...existing,
                    [parent]: { ...(existing[parent] || {}), [child]: value }
                };
            } else {
                (overrides[rankId].makeup as any)[category] = { ...existing, [field]: value };
            }
            return { ...prev, rankSalaryOverrides: overrides };
        });
    };

    const updateRankSaleRule = (rankId: string, category: ComboCategory, field: string, value: any) => {
        setRules(prev => {
            const overrides = { ...prev.rankSalaryOverrides };
            if (!overrides[rankId]) overrides[rankId] = {};
            const existing = overrides[rankId].sale || [];
            const idx = existing.findIndex((r: any) => r.category === category);
            if (idx >= 0) {
                const updated = [...existing];
                updated[idx] = { ...updated[idx], [field]: value };
                overrides[rankId].sale = updated;
            } else {
                overrides[rankId].sale = [...existing, { category, type: 'percent', value: 0, [field]: value }];
            }
            return { ...prev, rankSalaryOverrides: overrides };
        });
    };

    const updateRankReceptionRule = (rankId: string, category: ComboCategory, field: string, value: any) => {
        setRules(prev => {
            const overrides = { ...prev.rankSalaryOverrides };
            if (!overrides[rankId]) overrides[rankId] = {};
            const existing = overrides[rankId].reception || [];
            const idx = existing.findIndex((r: any) => r.category === category);
            if (idx >= 0) {
                const updated = [...existing];
                updated[idx] = { ...updated[idx], [field]: value };
                overrides[rankId].reception = updated;
            } else {
                overrides[rankId].reception = [...existing, { category, type: 'percent', value: 0, [field]: value }];
            }
            return { ...prev, rankSalaryOverrides: overrides };
        });
    };

    // ... (rest of code)

    // --- Dynamic Team Management ---
    const handleAddTeam = (teamName: string) => {
        if (!teamName.trim()) return;
        const name = teamName.trim();

        // 1. Update Global TEAMS Context (Important for Org Chart)
        setTeams(prevTeams => {
            const exists = prevTeams.some(t => t.id === name.toLowerCase() || t.name === name);
            if (exists) return prevTeams;
            console.log("Adding new dynamic team to Context:", name);
            return [...prevTeams, {
                id: name.toLowerCase(),
                name: name,
                salaryModes: ['product', 'percent'], // Default support both
                isSystem: false
            }];
        });

        // 2. Update Salary Rules
        setRules(prev => {
            const currentTeams = prev.enabledSalaryTeams || ['Sale', 'Lễ Tân', 'Photo', 'Makeup'];
            // Case-insensitive check
            const exists = currentTeams.some(t => t.toLowerCase() === name.toLowerCase());

            if (exists) return prev;

            // Check if we need to initialize default empty rules for this team? 
            // The getSafeRules() helper usually handles empty defaults, so strictly updating enabled list is enough.
            // But let's be safe and ensure the structure exists if it's 'customTeams'

            return {
                ...prev,
                enabledSalaryTeams: [...currentTeams, name]
            };
        });
    };

    const handleRemoveTeam = (teamName: string) => {
        setRules(prev => {
            const currentTeams = prev.enabledSalaryTeams || ['Sale', 'Lễ Tân', 'Photo', 'Makeup'];
            return {
                ...prev,
                enabledSalaryTeams: currentTeams.filter(t => t !== teamName)
            };
        });
    };

    const updateCustomTeamRule = (group: PersonnelGroup, teamKey: string, category: ComboCategory, field: keyof SalaryComponentConfig | 'phases', value: any) => {
        setRules(prev => {
            const safePrev = getSafeRules(prev);
            const targetGroup = group === 'staff' ? prev : safePrev[group];
            const currentCustomTeams = targetGroup?.customTeams || {};
            const teamRules = currentCustomTeams[teamKey] || [];

            const index = teamRules.findIndex((item: any) => item.category === category);
            let newItem;

            // If we are updating phases directly (array), value is the array
            if (field === 'phases') {
                if (index === -1) {
                    newItem = { category, type: 'percent', value: 0, paymentPhase: 'custom', phases: value };
                } else {
                    newItem = { ...teamRules[index], phases: value };
                }
            } else {
                if (index === -1) {
                    newItem = { category, type: 'percent', value: 0, paymentPhase: 'after_delivery', [field]: value };
                    if (field === 'type' && value === 'amount') newItem.value = 0;
                } else {
                    newItem = { ...teamRules[index], [field]: value };
                    if (field === 'type' && value === 'amount') newItem.value = 0;
                }
                // Auto init phases if needed
                if (field === 'paymentPhase' && value === 'custom' && !newItem.phases) {
                    newItem.phases = [
                        { phase: 'Giai đoạn 1', value: 0 },
                        { phase: 'Giai đoạn 2', value: 0 }
                    ];
                }
            }

            const newTeamRules = index === -1 ? [...teamRules, newItem] : teamRules.map((item: any, i: number) => i === index ? newItem : item);

            const updatedCustomTeams = { ...currentCustomTeams, [teamKey]: newTeamRules };

            if (group === 'staff') {
                return { ...prev, customTeams: updatedCustomTeams };
            } else {
                return {
                    ...prev,
                    [group]: { ...safePrev[group], customTeams: updatedCustomTeams }
                };
            }
        });
    };

    const updateSalaryRule = (group: PersonnelGroup, category: ComboCategory, team: 'sale' | 'reception', field: keyof SalaryComponentConfig | 'phases', value: any) => {
        setRules(prev => {
            const safePrev = getSafeRules(prev);
            const targetGroup = group === 'staff' ? prev : safePrev[group];
            const currentList = (group === 'staff' ? prev[team] : (targetGroup as any)[team]) || [];

            const index = currentList.findIndex((item: any) => item.category === category);
            let newItem;

            if (field === 'phases') {
                if (index === -1) {
                    newItem = { category, type: 'percent', value: 0, paymentPhase: 'custom', phases: value };
                } else {
                    newItem = { ...currentList[index], phases: value };
                }
            } else {
                if (index === -1) {
                    newItem = { category, type: 'percent', value: 0, paymentPhase: 'after_delivery', [field]: value };
                    if (field === 'type' && value === 'amount') newItem.value = 0;
                } else {
                    newItem = { ...currentList[index], [field]: value };
                    if (field === 'type' && value === 'amount') newItem.value = 0;
                }
                if (field === 'paymentPhase' && value === 'custom' && !newItem.phases) {
                    newItem.phases = [
                        { phase: 'Giai đoạn 1', value: 0 },
                        { phase: 'Giai đoạn 2', value: 0 }
                    ];
                }
            }

            const newList = index === -1 ? [...currentList, newItem] : currentList.map((item: any, i: number) => i === index ? newItem : item);

            if (group === 'staff') {
                return { ...prev, [team]: newList };
            } else {
                return {
                    ...prev,
                    [group]: { ...safePrev[group], [team]: newList }
                };
            }
        });
    };

    const getCustomTeamRule = (teamKey: string) => {
        const safeRules = getSafeRules(rules);
        const targetSafe = activeGroup === 'staff' ? safeRules : safeRules[activeGroup];
        const teamRules = targetSafe?.customTeams?.[teamKey] || [];
        return teamRules.find((r: any) => r.category === activeTab) || { type: 'percent', value: 0, paymentPhase: 'after_delivery', phases: [] };
    };

    const updatePhaseValue = (group: PersonnelGroup, category: ComboCategory, team: 'sale' | 'reception', phaseIndex: number, value: number) => {
        setRules(prev => {
            const safePrev = getSafeRules(prev);
            const targetGroup = group === 'staff' ? prev : safePrev[group];
            const list = (group === 'staff' ? prev[team] : (targetGroup as any)[team]) || [];

            const index = list.findIndex((item: any) => item.category === category);
            if (index === -1) return prev;

            const currentItem = list[index];
            if (!currentItem.phases) return prev;

            const newPhases = [...currentItem.phases];
            newPhases[phaseIndex] = { ...newPhases[phaseIndex], value };

            const newItem = { ...currentItem, phases: newPhases };
            const newList = [...list];
            newList[index] = newItem;

            if (group === 'staff') {
                return { ...prev, [team]: newList };
            } else {
                return {
                    ...prev,
                    [group]: { ...safePrev[group], [team]: newList }
                };
            }
        });
    };

    const updatePhotoRule = (group: PersonnelGroup, category: ComboCategory, field: keyof PhotoSalaryRule | 'percentRules', value: any) => {
        setRules(prev => {
            const safePrev = getSafeRules(prev);
            const targetGroup = group === 'staff' ? prev : safePrev[group];
            const currentRecord = (group === 'staff' ? prev.photo : (targetGroup as any).photo) || {};
            const currentCategoryRecord = currentRecord[category] || {};

            const newItem = { ...currentCategoryRecord, [field]: value };
            const newRecord = { ...currentRecord, [category]: newItem };

            if (group === 'staff') {
                return { ...prev, photo: newRecord };
            } else {
                return {
                    ...prev,
                    [group]: { ...safePrev[group], photo: newRecord }
                };
            }
        });
    };

    const updateMakeupRule = (group: PersonnelGroup, category: ComboCategory, field: string, value: any) => {
        setRules(prev => {
            const safePrev = getSafeRules(prev);
            const targetGroup = group === 'staff' ? prev : safePrev[group];
            const currentRecord = (group === 'staff' ? prev.makeup : (targetGroup as any).makeup) || {};
            const currentCategoryRecord = currentRecord[category] || {};

            let newItem = { ...currentCategoryRecord };

            if (field.includes('.')) {
                const [parent, child] = field.split('.');
                newItem = {
                    ...newItem,
                    [parent]: {
                        ...(newItem[parent as keyof typeof newItem] as any),
                        [child]: value
                    }
                };
            } else {
                newItem = { ...newItem, [field]: value };
            }

            const newRecord = { ...currentRecord, [category]: newItem };

            if (group === 'staff') {
                return { ...prev, makeup: newRecord };
            } else {
                return {
                    ...prev,
                    [group]: { ...safePrev[group], makeup: newRecord }
                };
            }
        });
    };

    const getCurrentRule = () => {
        const safeRules = getSafeRules(rules);
        const target = activeGroup === 'staff' ? rules : safeRules[activeGroup];

        const getListRule = (team: 'sale' | 'reception') => {
            const list = (activeGroup === 'staff' ? rules[team] : (target as any)[team]) || [];
            return list.find((r: any) => r.category === activeTab) || { type: 'percent', value: 0, paymentPhase: 'after_delivery', phases: [] };
        };

        const getRecordRule = (team: 'photo' | 'makeup') => {
            const record = (activeGroup === 'staff' ? rules[team] : (target as any)[team]) || {};
            return record[activeTab] || {};
        };

        const getUpsellRule = () => {
            if (activeGroup === 'staff') return safeRules.upsell;
            return (target as any).upsell;
        }

        return {
            sale: getListRule('sale'),
            reception: getListRule('reception'),
            photo: getRecordRule('photo'),
            makeup: getRecordRule('makeup'),
            upsell: getUpsellRule()
        };
    };

    const currentRulesData = getCurrentRule();

    const PAYMENT_PHASE_OPTIONS = [
        { value: 'contract_signing', label: 'Khi Ký hợp đồng' },
        { value: 'after_deposit', label: 'Sau khi Khách cọc' },
        { value: 'after_shoot', label: 'Ngày Chụp (Sau khi chụp)' },
        { value: 'engagement_return', label: 'Ngày trả đồ Ăn hỏi' },
        { value: 'wedding_return', label: 'Ngày trả đồ Cưới' },
        { value: 'after_delivery', label: 'Hoàn thành hợp đồng (Xác nhận trên App)' },
    ];

    const handleSave = async () => {
        setSaveState('saving');
        try {
            await new Promise(resolve => setTimeout(resolve, 500));
            setSaveState('saved');
            setTimeout(() => {
                setSaveState('idle');
                if (onClose) onClose();
            }, 1000);
        } catch (error) {
            console.error(error);
            setSaveState('idle');
        }
    };

    const renderMultiPhaseConfig = (team: 'sale' | 'reception', data: any) => {
        const isMultiPhase = data.paymentPhase === 'custom';
        const phases = data.phases || [];

        const handleAddPhase = () => {
            let newPhases = [...phases];
            if (!isMultiPhase || newPhases.length === 0) {
                newPhases = [
                    { phase: 'contract_signing', value: data.value || 0 },
                    { phase: 'after_delivery', value: 0 }
                ];
            } else {
                newPhases.push({ phase: 'after_delivery', value: 0 });
            }

            setRules(prev => {
                const safePrev = getSafeRules(prev);
                const updateList = (list: any[]) => {
                    const index = list.findIndex((item: any) => item.category === activeTab);
                    if (index === -1) return list;
                    const newItem = { ...list[index], paymentPhase: 'custom', phases: newPhases };
                    const newList = [...list];
                    newList[index] = newItem;
                    return newList;
                };
                if (activeGroup === 'staff') return { ...prev, [team]: updateList(prev[team]) };
                return { ...prev, [activeGroup]: { ...safePrev[activeGroup], [team]: updateList(safePrev[activeGroup]?.[team] as any || []) } };
            });
        };

        const handleRemovePhase = (idxToRemove: number) => {
            const newPhases = phases.filter((_: any, idx: number) => idx !== idxToRemove);

            if (newPhases.length <= 1) {
                updateSalaryRule(activeGroup, activeTab, team, 'paymentPhase', 'after_delivery');
            } else {
                setRules(prev => {
                    const safePrev = getSafeRules(prev);
                    const updateList = (list: any[]) => {
                        const index = list.findIndex((item: any) => item.category === activeTab);
                        if (index === -1) return list;
                        const newItem = { ...list[index], phases: newPhases };
                        const newList = [...list];
                        newList[index] = newItem;
                        return newList;
                    };
                    if (activeGroup === 'staff') return { ...prev, [team]: updateList(prev[team]) };
                    return { ...prev, [activeGroup]: { ...safePrev[activeGroup], [team]: updateList(safePrev[activeGroup]?.[team] as any || []) } };
                });
            }
        };

        return (
            <div className={`mt-4 pt-4 border-t border-gray-100 ${isMultiPhase ? 'bg-gray-50/50 -mx-5 px-5 pb-5' : ''}`}>
                <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-bold text-gray-700 uppercase">
                        {isMultiPhase ? 'Chi tiết các đợt thanh toán' : 'Thời điểm nhận lương'}
                    </label>
                    <button
                        onClick={handleAddPhase}
                        className="text-indigo-600 hover:text-indigo-800 text-xs font-bold flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        {isMultiPhase ? 'Thêm đợt' : 'Chia đợt thanh toán'}
                    </button>
                </div>

                {!isMultiPhase ? (
                    <select
                        value={data.paymentPhase === 'custom' ? 'after_delivery' : data.paymentPhase}
                        onChange={(e) => updateSalaryRule(activeGroup, activeTab, team, 'paymentPhase', e.target.value)}
                        className={inputClass}
                    >
                        {PAYMENT_PHASE_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                ) : (
                    <div className="space-y-3">
                        {phases.map((phase: any, idx: number) => (
                            <div key={idx} className="flex items-start gap-3 animate-fadeIn">
                                <div className="pt-2">
                                    <div className="bg-indigo-100 text-indigo-700 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                                        {idx + 1}
                                    </div>
                                </div>
                                <div className="flex-grow grid grid-cols-2 gap-3">
                                    <div className="col-span-1">
                                        <select
                                            value={PAYMENT_PHASE_OPTIONS.some(o => o.value === phase.phase) ? phase.phase : ''}
                                            onChange={(e) => {
                                                const newPhases = [...phases];
                                                newPhases[idx] = { ...newPhases[idx], phase: e.target.value };
                                                setRules(prev => {
                                                    const safePrev = getSafeRules(prev);
                                                    const updateList = (l: any[]) => {
                                                        const i = l.findIndex((it: any) => it.category === activeTab);
                                                        if (i === -1) return l;
                                                        l[i] = { ...l[i], phases: newPhases };
                                                        return [...l];
                                                    };
                                                    if (activeGroup === 'staff') return { ...prev, [team]: updateList(prev[team]) };
                                                    return { ...prev, [activeGroup]: { ...safePrev[activeGroup], [team]: updateList(safePrev[activeGroup]?.[team] as any || []) } };
                                                });
                                            }}
                                            className={`${inputClass} text-xs`}
                                        >
                                            <option value="" disabled>-- Chọn thời điểm --</option>
                                            {PAYMENT_PHASE_OPTIONS.map(opt => (
                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-span-1 relative">
                                        <MoneyInput
                                            value={phase.value}
                                            onChange={(val) => updatePhaseValue(activeGroup, activeTab, team, idx, val)}
                                            suffix="%"
                                            placeholder="Tỷ lệ %"
                                        />
                                    </div>
                                </div>
                                <button onClick={() => handleRemovePhase(idx)} className="mt-2 text-red-400 hover:text-red-600">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className={`bg-white dark:bg-gray-800 shadow rounded-lg p-6 ${fixedCategory ? 'shadow-none p-0' : ''}`}>
            {!fixedCategory && (
                <div className="border-b border-gray-200 mb-6 overflow-x-auto">
                    <nav className="-mb-px flex space-x-4">
                        {serviceCategories.map(category => (
                            <button
                                key={category}
                                onClick={() => setActiveTab(category)}
                                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === category
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                            >
                                {category}
                            </button>
                        ))}
                    </nav>
                </div>
            )}

            {/* Personnel Group Tabs & Rank Manager */}
            <div className="flex justify-center items-center gap-4 mb-8">
                <div className="inline-flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                    {(['staff', 'freelancer', 'apprentice'] as PersonnelGroup[]).map(group => (
                        <button
                            key={group}
                            onClick={() => setActiveGroup(group)}
                            className={`px-6 py-2 rounded-md text-sm font-bold transition-all ${activeGroup === group
                                ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-indigo-300'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                                }`}
                        >
                            {group === 'staff' ? 'Nhân viên' : group === 'freelancer' ? 'Freelancer' : 'Học viên'}
                        </button>
                    ))}
                </div>

                <button
                    onClick={() => setShowRankManager(true)}
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-bold border border-indigo-200 hover:bg-indigo-100 transition-colors flex items-center gap-2"
                >
                    ⚙️ Quản lý Cấp bậc
                </button>
            </div>

            {showRankManager && (
                <RankManagerModal
                    ranks={staffRanks}
                    onChange={handleUpdateRanks}
                    onClose={() => setShowRankManager(false)}
                />
            )}

            {/* Director & Secondary Team Settings */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Director Notice */}
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                    <h5 className="text-xs font-bold uppercase text-amber-700 dark:text-amber-300 mb-1">👔 Giám đốc & Phó Giám đốc</h5>
                    <p className="text-xs text-amber-600 dark:text-amber-200">
                        Tự động sử dụng mức lương <strong>Bậc 1</strong> (bậc cao nhất). Không cần cấu hình riêng.
                    </p>
                </div>

                {/* Secondary Team Salary Mode */}
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h5 className="text-xs font-bold uppercase text-blue-700 dark:text-blue-300 mb-1">🔄 Khi phụ trách nhóm phụ</h5>
                    <div className="flex items-center gap-2 mt-1">
                        <select
                            value={rules.secondaryTeamSalaryMode || 'default_rank'}
                            onChange={e => setRules(prev => ({ ...prev, secondaryTeamSalaryMode: e.target.value as any }))}
                            className="text-xs border border-blue-300 rounded-md px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium"
                        >
                            <option value="default_rank">Tính theo Bậc mặc định (Bậc 1)</option>
                            <option value="main_rank">Tính theo Bậc chính của nhân viên</option>
                        </select>
                    </div>
                    <p className="text-[10px] text-blue-500 dark:text-blue-300 mt-1 italic">
                        Áp dụng khi nhân viên team A phụ trách công việc của team B
                    </p>
                </div>
            </div>
            {/* Manage Teams Config */}
            <div className="mb-8 p-5 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-200 dark:border-gray-600">
                <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center justify-between">
                    <span>Quản lý Phòng Ban / Team</span>
                    <span className="text-xs font-normal text-gray-500 italic">Thêm các team khác ngoài mặc định để cấu hình lương</span>
                </h4>
                <div className="flex flex-wrap gap-2 mb-4">
                    {(() => {
                        // Use teams from SettingsContext as single source of truth
                        const enabledIds = rules.enabledSalaryTeams || teams.map(t => t.id);
                        const displayTeams = teams.filter(t => enabledIds.includes(t.id) || enabledIds.includes(t.name));

                        return displayTeams.map(team => (
                            <div key={team.id} className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${team.isSystem
                                ? 'bg-gray-100 text-gray-600 border-gray-200'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                }`}>
                                {TEAM_TRANSLATIONS[team.name] || team.name}
                                <button
                                    onClick={() => handleRemoveTeam(team.id)}
                                    className={`ml-2 focus:outline-none ${team.isSystem ? 'text-gray-400 hover:text-red-500' : 'text-indigo-400 hover:text-indigo-600'}`}
                                    title={team.isSystem ? "Ẩn team này khỏi cấu hình" : "Xóa team"}
                                >
                                    <XMarkIcon className="h-4 w-4" />
                                </button>
                            </div>
                        ));
                    })()}
                </div>
                <div className="flex gap-2 max-w-md">
                    <div className="flex-grow">
                        <input
                            type="text"
                            id="new-team-input"
                            placeholder="Nhập tên Team mới (VD: Quay phim)"
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    handleAddTeam(e.currentTarget.value);
                                    e.currentTarget.value = '';
                                }
                            }}
                        />
                    </div>
                    <button
                        onClick={() => {
                            const input = document.getElementById('new-team-input') as HTMLInputElement;
                            if (input) {
                                handleAddTeam(input.value);
                                input.value = '';
                            }
                        }}
                        className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    >
                        Thêm
                    </button>
                </div>

                {/* Quick Add Suggestions */}
                <div className="mt-2 flex flex-wrap gap-2 animate-fadeIn">
                    <span className="text-sm text-gray-500 flex items-center">Gợi ý thêm nhanh:</span>
                    {(() => {
                        // 1. Dynamic teams from actual personnel list ONLY
                        const staffTeams = Array.from(new Set(staffList.map((s: any) => s.team)))
                            .filter((t: any) => t && t.trim() !== '') as string[];

                        // 2. Deduplicate (case-insensitive check but keep original casing)
                        const uniqueMap = new Map();
                        staffTeams.forEach(t => {
                            if (!uniqueMap.has(t.toLowerCase())) {
                                uniqueMap.set(t.toLowerCase(), t);
                            }
                        });
                        const uniqueSuggestions = Array.from(uniqueMap.values());

                        // 3. Filter out teams that already exist in SettingsContext teams list
                        const existingTeamIds = teams.map(t => t.id.toLowerCase());
                        const existingTeamNames = teams.map(t => t.name.toLowerCase());

                        const finalSuggestions = uniqueSuggestions
                            .filter(t => !existingTeamIds.includes(t.toLowerCase()) && !existingTeamNames.includes(t.toLowerCase()) && !['system', 'khách hàng'].includes(t.toLowerCase()))
                            .sort();

                        if (finalSuggestions.length === 0) return <span className="text-sm text-gray-400 italic">Không có team mới từ nhân sự</span>;

                        return finalSuggestions.map(team => (
                            <button
                                key={team}
                                onClick={() => handleAddTeam(team)}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 transition-colors"
                            >
                                + {team}
                            </button>
                        ));
                    })()}
                </div>
            </div>

            {/* Content Grid */}
            <div className="space-y-8 animate-fadeIn">

                {/* Dynamic Grid for ALL Teams */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    {(() => {
                        // Use teams from SettingsContext as single source of truth
                        const enabledIds = rules.enabledSalaryTeams || teams.map(t => t.id);
                        const displayTeams = teams.filter(t => enabledIds.includes(t.id) || enabledIds.includes(t.name));

                        // Priority order: sale, reception, photo, makeup, editor, then others
                        const priority = ['sale', 'reception', 'photo', 'makeup', 'editor'];
                        const sortedTeams = [...displayTeams].sort((a, b) => {
                            const idxA = priority.indexOf(a.id);
                            const idxB = priority.indexOf(b.id);
                            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                            if (idxA !== -1) return -1;
                            if (idxB !== -1) return 1;
                            return a.name.localeCompare(b.name);
                        });

                        return sortedTeams.map(teamConfig => {
                            const team = teamConfig.name;
                            if (team.toLowerCase() === 'sale') {
                                return (
                                    <div key="Sale" className="bg-orange-50 dark:bg-orange-900/10 p-5 rounded-xl border border-orange-100 dark:border-orange-800 flex flex-col h-full">
                                        <h4 className="font-bold text-orange-800 dark:text-orange-300 mb-4 flex items-center gap-2 border-b border-orange-200 pb-2">
                                            Team {TEAM_TRANSLATIONS['Sale'] || 'Sale'}
                                        </h4>
                                        <div className="space-y-4 flex-grow">
                                            <div>
                                                <label className={labelClass}>Hình thức</label>
                                                <select
                                                    value={currentRulesData.sale.type}
                                                    onChange={e => updateSalaryRule(activeGroup, activeTab, 'sale', 'type', e.target.value)}
                                                    className={inputClass}
                                                >
                                                    <option value="percent">% Hoa hồng (Tùy chỉnh)</option>
                                                    <option value="amount">Cố định (theo gói)</option>
                                                </select>
                                            </div>

                                            {currentRulesData.sale.type === 'percent' ? (
                                                <div className="space-y-3">
                                                    <label className={labelClass}>{staffRanks.length > 0 ? 'Mức % MẶC ĐỊNH (= Bậc 1)' : 'Chi tiết mức % (Có thể nhập nhiều mức)'}</label>
                                                    {(currentRulesData.sale.percentRules || [{ percent: currentRulesData.sale.value || 0, base: 'package_price' }]).map((rule: any, idx: number) => (
                                                        <div key={idx} className="flex gap-2 items-center">
                                                            <div className="w-24 flex-shrink-0">
                                                                <MoneyInput
                                                                    value={rule.percent}
                                                                    onChange={(val) => {
                                                                        const existingRules = currentRulesData.sale.percentRules || [{ percent: currentRulesData.sale.value || 0, base: 'package_price' }];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], percent: val };
                                                                        updateSalaryRule(activeGroup, activeTab, 'sale', 'percentRules', newRules);
                                                                    }}
                                                                    suffix="%"
                                                                    placeholder="0"
                                                                />
                                                            </div>
                                                            <div className="flex-grow">
                                                                <select
                                                                    value={rule.base || 'package_price'}
                                                                    onChange={(e) => {
                                                                        const existingRules = currentRulesData.sale.percentRules || [{ percent: currentRulesData.sale.value || 0, base: 'package_price' }];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], base: e.target.value };
                                                                        updateSalaryRule(activeGroup, activeTab, 'sale', 'percentRules', newRules);
                                                                    }}
                                                                    className={`${inputClass} text-sm`}
                                                                >
                                                                    <option value="package_price">Theo Giá Gói (Sau KM)</option>
                                                                    <option value="total_contract">Theo Tổng HĐ (Gồm phát sinh)</option>
                                                                    <option value="net_revenue">Doanh thu Thực (Trừ chi phí)</option>
                                                                    <option value="incurred_costume">Theo Phát sinh Trang phục</option>
                                                                    <option value="incurred_print">Theo Phát sinh Ảnh in</option>
                                                                </select>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    const existingRules = currentRulesData.sale.percentRules || [{ percent: currentRulesData.sale.value || 0, base: 'package_price' }];
                                                                    const newRules = existingRules.filter((_, i) => i !== idx);
                                                                    updateSalaryRule(activeGroup, activeTab, 'sale', 'percentRules', newRules);
                                                                }}
                                                                className="text-red-500 hover:text-red-700 p-1"
                                                                title="Xóa dòng này"
                                                            >
                                                                <XMarkIcon className="w-5 h-5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <button
                                                        onClick={() => {
                                                            const existingRules = currentRulesData.sale.percentRules || [{ percent: 0, base: 'package_price' }];
                                                            const newRules = [...existingRules, { percent: 0, base: 'package_price' }];
                                                            updateSalaryRule(activeGroup, activeTab, 'sale', 'percentRules', newRules);
                                                        }}
                                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                                                    >
                                                        + Thêm mức tính khác
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="block w-full rounded-md border border-gray-200 bg-gray-100 p-2 text-sm text-gray-400 italic">
                                                    Cấu hình trong Gói Combo (Gồm các đợt)
                                                </div>
                                            )}
                                            {renderMultiPhaseConfig('sale', currentRulesData.sale)}
                                            {isRankedForTeam('Sale') && currentRulesData.sale.type === 'percent' && (
                                                <div className="mt-3">
                                                    <button
                                                        onClick={() => setShowRankOverrides(p => !p)}
                                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 mb-2"
                                                    >
                                                        {showRankOverrides ? '▼' : '▶'} Cấu hình Sale theo cấp bậc ({staffRanks.length} bậc)
                                                    </button>
                                                    {showRankOverrides && (
                                                        <div className="border border-indigo-200 rounded-lg p-3 bg-indigo-50/50 animate-fadeIn">
                                                            <p className="text-xs text-indigo-600 italic mb-2">Để trống = dùng mức % mặc định (Bậc 1) ở trên</p>
                                                            <div className="grid grid-cols-1 gap-2">
                                                                {staffRanks.map((rank, rIdx) => {
                                                                    const ov = (rules.rankSalaryOverrides?.[rank.id]?.sale || []).find((r: any) => r.category === activeTab) || {} as any;
                                                                    const isFirstRank = rIdx === 0;
                                                                    const defaultSalePercent = currentRulesData.sale.percentRules?.[0]?.percent || 0;
                                                                    return (
                                                                        <div key={rank.id} className="flex items-center gap-2 p-1.5 bg-white rounded border border-indigo-100">
                                                                            <span className="text-[11px] font-bold min-w-[60px] flex items-center gap-1 truncate">
                                                                                <span className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: rank.color || '#3B82F6' }}></span>
                                                                                {rank.name}
                                                                            </span>
                                                                            <div className="flex-1">
                                                                                <span className="text-[10px] text-gray-500">Hoa hồng %</span>
                                                                                <MoneyInput
                                                                                    value={ov.percentRules?.[0]?.percent ?? ov.value ?? (isFirstRank ? defaultSalePercent : 0)}
                                                                                    onChange={val => updateRankSaleRule(rank.id, activeTab, 'percentRules', [{ percent: val, base: currentRulesData.sale.percentRules?.[0]?.base || 'package_price' }])}
                                                                                    suffix="%"
                                                                                    placeholder={isFirstRank ? `${defaultSalePercent}%` : 'Mặc định'}
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            }

                            if (team.toLowerCase() === 'lễ tân' || team.toLowerCase() === 'reception') {
                                return (
                                    <div key="LeTan" className="bg-pink-50 dark:bg-pink-900/10 p-5 rounded-xl border border-pink-100 dark:border-pink-800 flex flex-col h-full">
                                        <h4 className="font-bold text-pink-800 dark:text-pink-300 mb-4 flex items-center gap-2 border-b border-pink-200 pb-2">
                                            Team {TEAM_TRANSLATIONS['Lễ Tân'] || 'Lễ Tân'}
                                        </h4>
                                        <div className="space-y-4 flex-grow">
                                            <div>
                                                <label className={labelClass}>Hình thức</label>
                                                <select
                                                    value={currentRulesData.reception.type}
                                                    onChange={e => updateSalaryRule(activeGroup, activeTab, 'reception', 'type', e.target.value)}
                                                    className={inputClass}
                                                >
                                                    <option value="percent">% Hoa hồng (Tùy chỉnh)</option>
                                                    <option value="amount">Cố định (theo gói)</option>
                                                </select>
                                            </div>

                                            {currentRulesData.reception.type === 'percent' ? (
                                                <div className="space-y-3">
                                                    <label className={labelClass}>{staffRanks.length > 0 ? 'Mức % MẶC ĐỊNH (= Bậc 1)' : 'Chi tiết mức % (Có thể nhập nhiều mức)'}</label>
                                                    {(currentRulesData.reception.percentRules || [{ percent: currentRulesData.reception.value || 0, base: 'package_price' }]).map((rule: any, idx: number) => (
                                                        <div key={idx} className="flex gap-2 items-center">
                                                            <div className="w-24 flex-shrink-0">
                                                                <MoneyInput
                                                                    value={rule.percent}
                                                                    onChange={(val) => {
                                                                        const existingRules = currentRulesData.reception.percentRules || [{ percent: currentRulesData.reception.value || 0, base: 'package_price' }];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], percent: val };
                                                                        updateSalaryRule(activeGroup, activeTab, 'reception', 'percentRules', newRules);
                                                                    }}
                                                                    suffix="%"
                                                                    placeholder="0"
                                                                />
                                                            </div>
                                                            <div className="flex-grow">
                                                                <select
                                                                    value={rule.base || 'package_price'}
                                                                    onChange={(e) => {
                                                                        const existingRules = currentRulesData.reception.percentRules || [{ percent: currentRulesData.reception.value || 0, base: 'package_price' }];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], base: e.target.value };
                                                                        updateSalaryRule(activeGroup, activeTab, 'reception', 'percentRules', newRules);
                                                                    }}
                                                                    className={`${inputClass} text-sm`}
                                                                >
                                                                    <option value="package_price">Theo Giá Gói (Sau KM)</option>
                                                                    <option value="total_contract">Theo Tổng HĐ (Gồm phát sinh)</option>
                                                                    <option value="net_revenue">Doanh thu Thực (Trừ chi phí)</option>
                                                                    <option value="incurred_costume">Theo Phát sinh Trang phục</option>
                                                                    <option value="incurred_print">Theo Phát sinh Ảnh in</option>
                                                                </select>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    const existingRules = currentRulesData.reception.percentRules || [{ percent: currentRulesData.reception.value || 0, base: 'package_price' }];
                                                                    const newRules = existingRules.filter((_, i) => i !== idx);
                                                                    updateSalaryRule(activeGroup, activeTab, 'reception', 'percentRules', newRules);
                                                                }}
                                                                className="text-red-500 hover:text-red-700 p-1"
                                                                title="Xóa dòng này"
                                                            >
                                                                <XMarkIcon className="w-5 h-5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <button
                                                        onClick={() => {
                                                            const existingRules = currentRulesData.reception.percentRules || [{ percent: 0, base: 'package_price' }];
                                                            const newRules = [...existingRules, { percent: 0, base: 'package_price' }];
                                                            updateSalaryRule(activeGroup, activeTab, 'reception', 'percentRules', newRules);
                                                        }}
                                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                                                    >
                                                        + Thêm mức tính khác
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="block w-full rounded-md border border-gray-200 bg-gray-100 p-2 text-sm text-gray-400 italic">
                                                    Cấu hình trong Gói Combo (Gồm các đợt)
                                                </div>
                                            )}
                                            {renderMultiPhaseConfig('reception', currentRulesData.reception)}
                                            {isRankedForTeam('Lễ Tân') && currentRulesData.reception.type === 'percent' && (
                                                <div className="mt-3">
                                                    <button
                                                        onClick={() => setShowRankOverrides(p => !p)}
                                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 mb-2"
                                                    >
                                                        {showRankOverrides ? '▼' : '▶'} Cấu hình Lễ Tân theo cấp bậc ({staffRanks.length} bậc)
                                                    </button>
                                                    {showRankOverrides && (
                                                        <div className="border border-indigo-200 rounded-lg p-3 bg-indigo-50/50 animate-fadeIn">
                                                            <p className="text-xs text-indigo-600 italic mb-2">Để trống = dùng mức % mặc định (Bậc 1) ở trên</p>
                                                            <div className="grid grid-cols-1 gap-2">
                                                                {staffRanks.map((rank, rIdx) => {
                                                                    const ov = (rules.rankSalaryOverrides?.[rank.id]?.reception || []).find((r: any) => r.category === activeTab) || {} as any;
                                                                    const isFirstRank = rIdx === 0;
                                                                    const defaultReceptionPercent = currentRulesData.reception.percentRules?.[0]?.percent || 0;
                                                                    return (
                                                                        <div key={rank.id} className="flex items-center gap-2 p-1.5 bg-white rounded border border-indigo-100">
                                                                            <span className="text-[11px] font-bold min-w-[60px] flex items-center gap-1 truncate">
                                                                                <span className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: rank.color || '#3B82F6' }}></span>
                                                                                {rank.name}
                                                                            </span>
                                                                            <div className="flex-1">
                                                                                <span className="text-[10px] text-gray-500">Hoa hồng %</span>
                                                                                <MoneyInput
                                                                                    value={ov.percentRules?.[0]?.percent ?? ov.value ?? (isFirstRank ? defaultReceptionPercent : 0)}
                                                                                    onChange={val => updateRankReceptionRule(rank.id, activeTab, 'percentRules', [{ percent: val, base: currentRulesData.reception.percentRules?.[0]?.base || 'package_price' }])}
                                                                                    suffix="%"
                                                                                    placeholder={isFirstRank ? `${defaultReceptionPercent}%` : 'Mặc định'}
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            }

                            if (team.toLowerCase() === 'photo') {
                                return (
                                    <div key="Photo" className="p-5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex flex-col h-full">
                                        <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-4 border-b pb-2 flex items-center justify-between">
                                            <span>Team {TEAM_TRANSLATIONS['Photo'] || 'Photo'}</span>
                                        </h4>
                                        <div className="space-y-4 flex-grow">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className={labelClass}>Hình thức</label>
                                                    <select
                                                        value={currentRulesData.photo.type || 'detail'}
                                                        onChange={e => updatePhotoRule(activeGroup, activeTab, 'type', e.target.value)}
                                                        className={inputClass}
                                                    >
                                                        <option value="detail">Chi tiết (Mặc định)</option>
                                                        <option value="fixed">Cố định (theo gói)</option>
                                                    </select>
                                                </div>
                                                {currentRulesData.photo.type === 'fixed' && (
                                                    <div>
                                                        <label className={labelClass}>Lương cố định</label>
                                                        <div className="block w-full rounded-md border border-gray-200 bg-gray-100 p-2 text-sm text-gray-400 italic">
                                                            Cấu hình trong Gói Combo
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {(currentRulesData.photo.type === 'detail' || !currentRulesData.photo.type) && (
                                                <>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
                                                        <div>
                                                            <label className={`${labelClass} min-h-[32px] flex items-end`}>{staffRanks.length > 0 ? 'Lương chụp MẶC ĐỊNH (= Bậc 1)' : 'Lương chụp (Studio/Concept)'}</label>
                                                            <MoneyInput
                                                                value={currentRulesData.photo.perConcept || 0}
                                                                onChange={val => updatePhotoRule(activeGroup, activeTab, 'perConcept', val)}
                                                                placeholder="VNĐ/Concept"
                                                            />
                                                            <span className={helperTextClass}>Trả theo số lượng concept chụp</span>
                                                        </div>
                                                    </div>
                                                    {/* --- HẬU KỲ SECTION --- */}
                                                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                            <div>
                                                                <label className={labelClass}>Hình thức lương Hậu kỳ</label>
                                                                <select
                                                                    value={(currentRulesData.photo as any).editorPaymentType || 'per_photo'}
                                                                    onChange={e => updatePhotoRule(activeGroup, activeTab, 'editorPaymentType', e.target.value)}
                                                                    className={inputClass}
                                                                >
                                                                    <option value="per_photo">Theo ảnh sửa (đ/ảnh)</option>
                                                                    <option value="fixed">Cố định (VNĐ/gói)</option>
                                                                </select>
                                                            </div>
                                                            {((currentRulesData.photo as any).editorPaymentType || 'per_photo') === 'per_photo' ? (
                                                                <div>
                                                                    <label className={`${labelClass} min-h-[32px] flex items-end`}>{staffRanks.length > 0 ? 'Lương Hậu kỳ MĐ (= Bậc 1)' : 'Lương Hậu kỳ (đ/ảnh)'}</label>
                                                                    <MoneyInput
                                                                        value={(typeof currentRulesData.photo.perPhoto === 'object' ? currentRulesData.photo.perPhoto.baseRate : currentRulesData.photo.perPhoto) || 0}
                                                                        onChange={val => updatePhotoRule(activeGroup, activeTab, 'perPhoto', val)}
                                                                        placeholder="VNĐ/Ảnh"
                                                                    />
                                                                    <span className={helperTextClass}>Trả theo số lượng ảnh sửa</span>
                                                                </div>
                                                            ) : (
                                                                <div>
                                                                    <label className={`${labelClass} min-h-[32px] flex items-end`}>{staffRanks.length > 0 ? 'Lương HK cố định MĐ (= Bậc 1)' : 'Lương Hậu kỳ cố định'}</label>
                                                                    <MoneyInput
                                                                        value={(currentRulesData.photo as any).editorFixedAmount || 0}
                                                                        onChange={val => updatePhotoRule(activeGroup, activeTab, 'editorFixedAmount', val)}
                                                                        placeholder="VNĐ/Gói"
                                                                    />
                                                                    <span className={helperTextClass}>Trả cố định cho mỗi hợp đồng/gói</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {isRankedForTeam('Photo') && (
                                                        <div className="mt-3">
                                                            <button
                                                                onClick={() => setShowRankOverrides(p => !p)}
                                                                className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 mb-2"
                                                            >
                                                                {showRankOverrides ? '▼' : '▶'} Cấu hình theo cấp bậc ({staffRanks.length} bậc)
                                                            </button>
                                                            {showRankOverrides && (
                                                                <div className="border border-indigo-200 rounded-lg p-3 bg-indigo-50/50 animate-fadeIn">
                                                                    <p className="text-xs text-indigo-600 italic mb-2">Để trống = dùng giá trị mặc định ở trên</p>
                                                                    <div className="grid grid-cols-1 gap-2">
                                                                        {staffRanks.map((rank, rIdx) => {
                                                                            const ov = (rules.rankSalaryOverrides?.[rank.id]?.photo as any)?.[activeTab] || {};
                                                                            const isFirstRank = rIdx === 0;
                                                                            const defaultPerConcept = currentRulesData.photo.perConcept || 0;
                                                                            const defaultPerPhoto = (typeof currentRulesData.photo.perPhoto === 'object' ? currentRulesData.photo.perPhoto.baseRate : currentRulesData.photo.perPhoto) || 0;
                                                                            return (
                                                                                <div key={rank.id} className="flex items-center gap-3 p-2 bg-white rounded border border-indigo-100">
                                                                                    <span className="text-[11px] font-bold flex items-center gap-1 min-w-[80px] flex-shrink-0">
                                                                                        <span className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: rank.color || '#3B82F6' }}></span>
                                                                                        {rank.name}
                                                                                    </span>
                                                                                    <div className="flex gap-2 flex-1">
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <span className="text-[9px] text-gray-400 block">Chụp/concept</span>
                                                                                            <MoneyInput
                                                                                                value={ov.perConcept || (isFirstRank ? defaultPerConcept : 0)}
                                                                                                onChange={val => updateRankPhotoRule(rank.id, activeTab, 'perConcept', val)}
                                                                                                placeholder={isFirstRank ? `${defaultPerConcept.toLocaleString()}` : 'MĐ'}
                                                                                            />
                                                                                        </div>
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <span className="text-[9px] text-gray-400 block">Hậu kỳ/ảnh</span>
                                                                                            <MoneyInput
                                                                                                value={ov.perPhoto || (isFirstRank ? defaultPerPhoto : 0)}
                                                                                                onChange={val => updateRankPhotoRule(rank.id, activeTab, 'perPhoto', val)}
                                                                                                placeholder={isFirstRank ? `${defaultPerPhoto.toLocaleString()}` : 'MĐ'}
                                                                                            />
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </>
                                            )}

                                            {/* UPSELL CONFIGURATION FOR PHOTO - Always Visible */}
                                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 mt-4">
                                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block uppercase flex items-center gap-2">
                                                    <span className="text-yellow-500">★</span> Thưởng thêm / Upsale (%)
                                                </label>
                                                <div className="space-y-3">
                                                    {(currentRulesData.photo.percentRules || []).map((rule: any, idx: number) => (
                                                        <div key={idx} className="flex gap-2 items-center animate-fadeIn">
                                                            <div className="w-24 flex-shrink-0">
                                                                <MoneyInput
                                                                    value={rule.percent}
                                                                    onChange={(val) => {
                                                                        const existingRules = currentRulesData.photo.percentRules || [];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], percent: val };
                                                                        updatePhotoRule(activeGroup, activeTab, 'percentRules', newRules);
                                                                    }}
                                                                    suffix="%"
                                                                    placeholder="0"
                                                                />
                                                            </div>
                                                            <div className="flex-grow">
                                                                <select
                                                                    value={rule.base || 'incurred_print'}
                                                                    onChange={(e) => {
                                                                        const existingRules = currentRulesData.photo.percentRules || [];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], base: e.target.value };
                                                                        updatePhotoRule(activeGroup, activeTab, 'percentRules', newRules);
                                                                    }}
                                                                    className={`${inputClass} text-sm`}
                                                                >
                                                                    <option value="package_price">Theo Giá Gói</option>
                                                                    <option value="total_contract">Theo Tổng HĐ</option>
                                                                    <option value="net_revenue">Doanh thu Thực</option>
                                                                    <option value="incurred_costume">Theo Phát sinh Trang phục</option>
                                                                    <option value="incurred_print">Theo Phát sinh Ảnh in</option>
                                                                </select>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    const existingRules = currentRulesData.photo.percentRules || [];
                                                                    const newRules = existingRules.filter((_: any, i: number) => i !== idx);
                                                                    updatePhotoRule(activeGroup, activeTab, 'percentRules', newRules);
                                                                }}
                                                                className="text-red-500 hover:text-red-700 p-1"
                                                            >
                                                                <XMarkIcon className="w-5 h-5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <button
                                                        onClick={() => {
                                                            const existingRules = currentRulesData.photo.percentRules || [];
                                                            const newRules = [...existingRules, { percent: 0, base: 'incurred_print' }];
                                                            updatePhotoRule(activeGroup, activeTab, 'percentRules', newRules);
                                                        }}
                                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                                                    >
                                                        + Thêm mức thưởng %
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }

                            if (team.toLowerCase() === 'makeup') {
                                return (
                                    <div key="Makeup" className="p-5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex flex-col h-full">
                                        <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-4 border-b pb-2">
                                            Team {TEAM_TRANSLATIONS['Makeup'] || 'Makeup'}
                                        </h4>
                                        <div className="space-y-4 flex-grow">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className={labelClass}>Hình thức</label>
                                                    <select
                                                        value={currentRulesData.makeup.type || 'detail'}
                                                        onChange={e => updateMakeupRule(activeGroup, activeTab, 'type', e.target.value)}
                                                        className={inputClass}
                                                    >
                                                        <option value="detail">Chi tiết (Mặc định)</option>
                                                        <option value="fixed">Cố định (theo gói)</option>
                                                    </select>
                                                </div>
                                                {currentRulesData.makeup.type === 'fixed' && (
                                                    <div>
                                                        <label className={labelClass}>Lương cố định</label>
                                                        <div className="block w-full rounded-md border border-gray-200 bg-gray-100 p-2 text-sm text-gray-400 italic">
                                                            Cấu hình trong Gói Combo
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {(currentRulesData.makeup.type === 'detail' || !currentRulesData.makeup.type) && (
                                                <>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                                                        <div>
                                                            <label className={`${labelClass} min-h-[32px] flex items-end`}>{staffRanks.length > 0 ? 'Makeup Studio MẶC ĐỊNH (= Bậc 1)' : 'Makeup tại Studio (Concept đầu)'}</label>
                                                            <MoneyInput
                                                                value={currentRulesData.makeup.studio?.firstConcept || 0}
                                                                onChange={val => updateMakeupRule(activeGroup, activeTab, 'studio.firstConcept', val)}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className={`${labelClass} min-h-[32px] flex items-end`}>Concept tiếp theo (+)</label>
                                                            <MoneyInput
                                                                value={currentRulesData.makeup.studio?.nextConcept || 0}
                                                                onChange={val => updateMakeupRule(activeGroup, activeTab, 'studio.nextConcept', val)}
                                                            />
                                                        </div>
                                                    </div>
                                                    {/* --- Con gái nhỏ pricing (Gia đình only) --- */}
                                                    {activeTab === 'Gia đình' && (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4 p-3 bg-pink-50 dark:bg-pink-900/10 border border-pink-200 dark:border-pink-800 rounded-lg">
                                                            <div>
                                                                <label className={`${labelClass} min-h-[32px] flex items-end text-pink-700 dark:text-pink-300`}>👧 Con gái nhỏ — Concept đầu</label>
                                                                <MoneyInput
                                                                    value={currentRulesData.makeup.studio?.childFirstConcept || 0}
                                                                    onChange={val => updateMakeupRule(activeGroup, activeTab, 'studio.childFirstConcept', val)}
                                                                />
                                                                <p className="text-[10px] text-pink-500 mt-0.5 italic">Giá makeup cho con gái nhỏ (thay vì dùng giá Baby)</p>
                                                            </div>
                                                            <div>
                                                                <label className={`${labelClass} min-h-[32px] flex items-end text-pink-700 dark:text-pink-300`}>👧 Con gái nhỏ — Concept tiếp</label>
                                                                <MoneyInput
                                                                    value={currentRulesData.makeup.studio?.childNextConcept || 0}
                                                                    onChange={val => updateMakeupRule(activeGroup, activeTab, 'studio.childNextConcept', val)}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        <div>
                                                            <label className={`${labelClass} min-h-[32px] flex items-end`}>Ngày tổ chức (Base)</label>
                                                            <MoneyInput
                                                                value={currentRulesData.makeup.eventDay?.base || 0}
                                                                onChange={val => updateMakeupRule(activeGroup, activeTab, 'eventDay.base', val)}
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className={`${labelClass} min-h-[32px] flex items-end`}>Phụ phí di chuyển (đ/km)</label>
                                                            <MoneyInput
                                                                value={currentRulesData.makeup.eventDay?.travelFeePerKm || 0}
                                                                onChange={val => updateMakeupRule(activeGroup, activeTab, 'eventDay.travelFeePerKm', val)}
                                                            />
                                                        </div>
                                                    </div>
                                                    {isRankedForTeam('Makeup') && (
                                                        <div className="mt-3">
                                                            <button
                                                                onClick={() => setShowRankOverrides(p => !p)}
                                                                className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1 mb-2"
                                                            >
                                                                {showRankOverrides ? '▼' : '▶'} Cấu hình Makeup theo cấp bậc ({staffRanks.length} bậc)
                                                            </button>
                                                            {showRankOverrides && (
                                                                <div className="border border-indigo-200 rounded-lg p-3 bg-indigo-50/50 animate-fadeIn">
                                                                    <p className="text-xs text-indigo-600 italic mb-2">Để trống = dùng giá trị mặc định ở trên</p>
                                                                    <div className="grid grid-cols-1 gap-2">
                                                                        {staffRanks.map((rank, rIdx) => {
                                                                            const ov = (rules.rankSalaryOverrides?.[rank.id]?.makeup as any)?.[activeTab] || {};
                                                                            const isFirstRank = rIdx === 0;
                                                                            const defaultFirstConcept = currentRulesData.makeup.studio?.firstConcept || 0;
                                                                            const defaultNextConcept = currentRulesData.makeup.studio?.nextConcept || 0;
                                                                            const defaultEventBase = currentRulesData.makeup.eventDay?.base || 0;
                                                                            return (
                                                                                <div key={rank.id} className="flex items-center gap-3 p-2 bg-white rounded border border-indigo-100">
                                                                                    <span className="text-[11px] font-bold flex items-center gap-1 min-w-[80px] flex-shrink-0">
                                                                                        <span className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: rank.color || '#3B82F6' }}></span>
                                                                                        {rank.name}
                                                                                    </span>
                                                                                    <div className="flex gap-2 flex-1">
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <span className="text-[9px] text-gray-400 block">Concept đầu</span>
                                                                                            <MoneyInput
                                                                                                value={ov.studio?.firstConcept || (isFirstRank ? defaultFirstConcept : 0)}
                                                                                                onChange={val => updateRankMakeupRule(rank.id, activeTab, 'studio.firstConcept', val)}
                                                                                                placeholder={isFirstRank ? `${defaultFirstConcept.toLocaleString()}` : 'MĐ'}
                                                                                            />
                                                                                        </div>
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <span className="text-[9px] text-gray-400 block">Concept tiếp</span>
                                                                                            <MoneyInput
                                                                                                value={ov.studio?.nextConcept || (isFirstRank ? defaultNextConcept : 0)}
                                                                                                onChange={val => updateRankMakeupRule(rank.id, activeTab, 'studio.nextConcept', val)}
                                                                                                placeholder={isFirstRank ? `${defaultNextConcept.toLocaleString()}` : 'MĐ'}
                                                                                            />
                                                                                        </div>
                                                                                        <div className="flex-1 min-w-0">
                                                                                            <span className="text-[9px] text-gray-400 block">Ngày tổ chức</span>
                                                                                            <MoneyInput
                                                                                                value={ov.eventDay?.base || (isFirstRank ? defaultEventBase : 0)}
                                                                                                onChange={val => updateRankMakeupRule(rank.id, activeTab, 'eventDay.base', val)}
                                                                                                placeholder={isFirstRank ? `${defaultEventBase.toLocaleString()}` : 'MĐ'}
                                                                                            />
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </>
                                            )}

                                            {/* UPSELL CONFIGURATION FOR MAKEUP - Always Visible */}
                                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 mt-4">
                                                <label className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 block uppercase flex items-center gap-2">
                                                    <span className="text-yellow-500">★</span> Thưởng thêm / Upsale (%)
                                                </label>
                                                <div className="space-y-3">
                                                    {(currentRulesData.makeup.percentRules || []).map((rule: any, idx: number) => (
                                                        <div key={idx} className="flex gap-2 items-center animate-fadeIn">
                                                            <div className="w-24 flex-shrink-0">
                                                                <MoneyInput
                                                                    value={rule.percent}
                                                                    onChange={(val) => {
                                                                        const existingRules = currentRulesData.makeup.percentRules || [];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], percent: val };
                                                                        updateMakeupRule(activeGroup, activeTab, 'percentRules', newRules);
                                                                    }}
                                                                    suffix="%"
                                                                    placeholder="0"
                                                                />
                                                            </div>
                                                            <div className="flex-grow">
                                                                <select
                                                                    value={rule.base || 'incurred_costume'}
                                                                    onChange={(e) => {
                                                                        const existingRules = currentRulesData.makeup.percentRules || [];
                                                                        const newRules = [...existingRules];
                                                                        newRules[idx] = { ...newRules[idx], base: e.target.value };
                                                                        updateMakeupRule(activeGroup, activeTab, 'percentRules', newRules);
                                                                    }}
                                                                    className={`${inputClass} text-sm`}
                                                                >
                                                                    <option value="package_price">Theo Giá Gói</option>
                                                                    <option value="total_contract">Theo Tổng HĐ</option>
                                                                    <option value="net_revenue">Doanh thu Thực</option>
                                                                    <option value="incurred_costume">Theo Phát sinh Trang phục</option>
                                                                    <option value="incurred_print">Theo Phát sinh Ảnh in</option>
                                                                </select>
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    const existingRules = currentRulesData.makeup.percentRules || [];
                                                                    const newRules = existingRules.filter((_: any, i: number) => i !== idx);
                                                                    updateMakeupRule(activeGroup, activeTab, 'percentRules', newRules);
                                                                }}
                                                                className="text-red-500 hover:text-red-700 p-1"
                                                            >
                                                                <XMarkIcon className="w-5 h-5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <button
                                                        onClick={() => {
                                                            const existingRules = currentRulesData.makeup.percentRules || [];
                                                            const newRules = [...existingRules, { percent: 0, base: 'incurred_costume' }];
                                                            updateMakeupRule(activeGroup, activeTab, 'percentRules', newRules);
                                                        }}
                                                        className="text-sm text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                                                    >
                                                        + Thêm mức thưởng %
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            }

                            // Render Custom Team
                            const ruleData = getCustomTeamRule(team);
                            return (
                                <div key={team} className="bg-gray-50 dark:bg-gray-700/30 p-5 rounded-xl border border-gray-200 dark:border-gray-600 flex flex-col h-full">
                                    <div className="flex justify-between items-start mb-4 border-b border-gray-200 dark:border-gray-600 pb-2">
                                        <h4 className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                            Team {TEAM_TRANSLATIONS[team] || team}
                                        </h4>
                                    </div>

                                    <div className="space-y-4 flex-grow">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className={labelClass}>Hình thức</label>
                                                <select
                                                    value={ruleData.type || 'percent'}
                                                    onChange={e => updateCustomTeamRule(activeGroup, team, activeTab, 'type', e.target.value)}
                                                    className={inputClass}
                                                >
                                                    <option value="percent">% Hợp đồng</option>
                                                    <option value="amount">Cố định (theo gói)</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className={labelClass}>Tổng Giá trị</label>
                                                {ruleData.type === 'percent' ? (
                                                    <MoneyInput
                                                        value={ruleData.value || 0}
                                                        onChange={val => updateCustomTeamRule(activeGroup, team, activeTab, 'value', val)}
                                                        suffix="%"
                                                    />
                                                ) : (
                                                    <div className="block w-full rounded-md border border-gray-200 bg-gray-100 p-2 text-sm text-gray-400 italic">
                                                        Cấu hình trong Gói Combo (Gồm các đợt)
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Dynamic Phase Config for Custom Team - REUSING LOGIC */}
                                        {(() => {
                                            const isMultiPhase = ruleData.paymentPhase === 'custom';
                                            const phases = ruleData.phases || [];

                                            const handleAddPhase = () => {
                                                let newPhases = [...phases];
                                                if (!isMultiPhase || newPhases.length === 0) {
                                                    newPhases = [
                                                        { phase: 'contract_signing', value: ruleData.value || 0 },
                                                        { phase: 'after_delivery', value: 0 }
                                                    ];
                                                } else {
                                                    newPhases.push({ phase: 'after_delivery', value: 0 });
                                                }
                                                updateCustomTeamRule(activeGroup, team, activeTab, 'phases', newPhases);
                                            };

                                            const handleRemovePhase = (idx: number) => {
                                                const newPhases = phases.filter((_: any, i: number) => i !== idx);
                                                if (newPhases.length <= 1) {
                                                    updateCustomTeamRule(activeGroup, team, activeTab, 'paymentPhase', 'after_delivery');
                                                } else {
                                                    updateCustomTeamRule(activeGroup, team, activeTab, 'phases', newPhases);
                                                }
                                            };

                                            return (
                                                <div className={`mt-4 pt-4 border-t border-gray-100 ${isMultiPhase ? 'bg-gray-50/50 -mx-5 px-5 pb-5' : ''}`}>
                                                    <div className="flex items-center justify-between mb-3">
                                                        <label className="text-sm font-bold text-gray-700 uppercase">
                                                            {isMultiPhase ? 'Chi tiết các đợt thanh toán' : 'Thời điểm nhận lương'}
                                                        </label>
                                                        <button
                                                            onClick={handleAddPhase}
                                                            className="text-indigo-600 hover:text-indigo-800 text-xs font-bold flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded transition-colors"
                                                        >
                                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                            </svg>
                                                            {isMultiPhase ? 'Thêm đợt' : 'Chia đợt thanh toán'}
                                                        </button>
                                                    </div>

                                                    {!isMultiPhase ? (
                                                        <select
                                                            value={ruleData.paymentPhase === 'custom' ? 'after_delivery' : ruleData.paymentPhase}
                                                            onChange={(e) => updateCustomTeamRule(activeGroup, team, activeTab, 'paymentPhase', e.target.value)}
                                                            className={inputClass}
                                                        >
                                                            {PAYMENT_PHASE_OPTIONS.map(opt => (
                                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <div className="space-y-3">
                                                            {phases.map((phase: any, idx: number) => (
                                                                <div key={idx} className="flex items-start gap-3 animate-fadeIn">
                                                                    <div className="pt-2">
                                                                        <div className="bg-indigo-100 text-indigo-700 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                                                                            {idx + 1}
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex-grow grid grid-cols-2 gap-3">
                                                                        <div className="col-span-1">
                                                                            <select
                                                                                value={PAYMENT_PHASE_OPTIONS.some(o => o.value === phase.phase) ? phase.phase : ''}
                                                                                onChange={(e) => {
                                                                                    const newPhases = [...phases];
                                                                                    newPhases[idx] = { ...newPhases[idx], phase: e.target.value };
                                                                                    updateCustomTeamRule(activeGroup, team, activeTab, 'phases', newPhases);
                                                                                }}
                                                                                className={`${inputClass} text-xs`}
                                                                            >
                                                                                <option value="" disabled>-- Chọn thời điểm --</option>
                                                                                {PAYMENT_PHASE_OPTIONS.map(opt => (
                                                                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                                                ))}
                                                                            </select>
                                                                        </div>
                                                                        <div className="col-span-1 relative">
                                                                            <MoneyInput
                                                                                value={phase.value}
                                                                                onChange={(val) => {
                                                                                    const newPhases = [...phases];
                                                                                    newPhases[idx] = { ...newPhases[idx], value: val };
                                                                                    updateCustomTeamRule(activeGroup, team, activeTab, 'phases', newPhases);
                                                                                }}
                                                                                suffix="%"
                                                                                placeholder="Tỷ lệ %"
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                    <button onClick={() => handleRemovePhase(idx)} className="mt-2 text-red-400 hover:text-red-600">
                                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                                        </svg>
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}

                                    </div>
                                </div>
                            );

                        });
                    })()
                    }
                </div>

                {/* Global Bonuses Configuration */}
                <div className="mt-8 p-5 rounded-xl border border-purple-200 bg-purple-50 dark:bg-purple-900/10 dark:border-purple-800">
                    <h4 className="font-bold text-purple-800 dark:text-purple-300 mb-4 flex items-center gap-2 border-b border-purple-200 pb-2">
                        Cấu hình Thưởng chung (Toàn công ty)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {/* HIDDEN AS REQUESTED
                        <div>
                            <label className={labelClass}>Thưởng chuyên cần</label>
                            <MoneyInput
                                value={rules.bonuses?.attendance?.amount || 0}
                                onChange={(val) => setRules(prev => ({
                                    ...prev,
                                    bonuses: { ...prev.bonuses, attendance: { ...prev.bonuses.attendance, amount: val } }
                                }))}
                            />
                            <span className={helperTextClass}>Thưởng khi đủ công & không vi phạm</span>
                        </div>
                        */}
                        <div>
                            <label className={labelClass}>Thưởng Feedback (5 Sao)</label>
                            <MoneyInput
                                value={rules.bonuses?.fiveStarRating?.amount || 0}
                                onChange={(val) => setRules(prev => ({
                                    ...prev,
                                    bonuses: { ...prev.bonuses, fiveStarRating: { ...prev.bonuses.fiveStarRating, amount: val } }
                                }))}
                            />
                            <span className={helperTextClass}>Thưởng/lần khi khách khen ngợi</span>
                        </div>
                        {/* HIDDEN AS REQUESTED
                        <div>
                            <label className={labelClass}>Thưởng nhân viên xuất sắc</label>
                            <MoneyInput
                                value={rules.bonuses?.excellentStaff || 0}
                                onChange={(val) => setRules(prev => ({
                                    ...prev,
                                    bonuses: { ...prev.bonuses, excellentStaff: val }
                                }))}
                            />
                            <span className={helperTextClass}>Thưởng nóng cuối tháng</span>
                        </div>
                        */}
                    </div>
                </div>



            </div >

            <div className="mt-8 flex justify-end pt-4 border-t gap-3">
                {onClose && (
                    <button
                        onClick={onClose}
                        className="px-6 py-2 rounded-lg font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all border border-gray-300"
                    >
                        Hủy
                    </button>
                )}
                <button
                    onClick={handleSave}
                    disabled={saveState === 'saving'}
                    className={`px-8 py-2 rounded-lg font-bold text-white transition-all shadow-md flex items-center gap-2 ${saveState === 'saved' ? 'bg-green-600' : 'bg-indigo-600 hover:bg-indigo-700'
                        }`}
                >
                    {saveState === 'saving' ? (
                        <>
                            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Đang lưu...
                        </>
                    ) : saveState === 'saved' ? 'Đã lưu cấu hình!' : 'Lưu Thay Đổi'}
                </button>
            </div>
        </div >
    );
};

export default SalarySettings;
