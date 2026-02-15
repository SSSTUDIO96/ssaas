
import React, { useState, useEffect } from 'react';
import { ComboPackage, ComboCategory, IncludedPrintProduct, Team, PrintProductGroup, PrintProduct, PSCConfig, StaffRankConfig } from '../../../../types';
import { TEAMS, TEAM_TRANSLATIONS } from '../../../../constants';
import CurrencyInput from '../../../../components/CurrencyInput';
import { initialSalaryRules } from '../../../../data/salaryRules';
// import { initialPrintProducts } from '../../../../data/pricing/printProducts'; // REMOVED
// import { useSettings } from '../../../../contexts/AppContext'; // ALREADY IMPORTED
import { useComboCostCalculator } from './useComboCostCalculator';
import { useSettings } from '../../../../contexts/AppContext';

import { normalizeGroupName } from '../../../../utils/textUtils';
import { generateShootDetails, generateProductDetails, generateEventDetails } from '../../../../utils/pricingDisplayUtils';
import { ServiceCard } from '../../../overview/landing/LandingComponents';
import { ImageConfig } from '../../../../types';

const PREVIEW_IMAGE_CONFIG: ImageConfig = {
    imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
    position: { x: 50, y: 50 },
    zoom: 100
};

// --- Icons ---
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);

interface ComboPackageModalProps {
    pkg: ComboPackage | null;
    category: ComboCategory;
    isOpen: boolean;
    onClose: () => void;
    onSave: (pkg: ComboPackage) => void;
}

const ComboPackageModal: React.FC<ComboPackageModalProps> = ({ isOpen, onClose, onSave, pkg, category }) => {
    const { salaryRules, printProducts } = useSettings(); // Added printProducts
    const [formData, setFormData] = useState<ComboPackage | null>(null);
    const [printRowGroups, setPrintRowGroups] = useState<Record<string, PrintProductGroup | ''>>({});
    const [activePrintSuggestion, setActivePrintSuggestion] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<'info' | 'display'>('info');
    const [isCustomizingDisplay, setIsCustomizingDisplay] = useState(false);
    const staffRanks: StaffRankConfig[] = React.useMemo(() => (salaryRules?.staffRanks || []).sort((a: StaffRankConfig, b: StaffRankConfig) => a.order - b.order), [salaryRules?.staffRanks]);

    // Derived dynamic groups from actual products
    const dynamicGroups = React.useMemo(() => {
        const groups = new Set(printProducts.map(p => normalizeGroupName(p.group || '')).filter(Boolean));
        return Array.from(groups).sort() as string[];
    }, [printProducts]);

    const calculatedCosts = useComboCostCalculator(formData);

    const handleValueChange = (field: keyof ComboPackage, value: any) => {
        setFormData(prev => prev ? { ...prev, [field]: value } : null);
    };

    const handleInfoChange = (section: 'shootInfo' | 'productInfo' | 'salaryConfig' | 'freelancerSalaryConfig' | 'apprenticeSalaryConfig', field: string, value: any) => {
        setFormData(prev => {
            if (!prev) return null;

            // Handle salary configs which are top-level keys now or nested
            if (section === 'salaryConfig' || section === 'freelancerSalaryConfig' || section === 'apprenticeSalaryConfig') {
                return {
                    ...prev,
                    [section]: {
                        ...(prev[section as keyof ComboPackage] as any),
                        [field]: value
                    }
                };
            }

            // Handle standard sections (shootInfo, productInfo)
            const newState = {
                ...prev,
                [section]: {
                    ...(prev[section as keyof ComboPackage] as any),
                    [field]: value
                }
            };

            // Side effects
            if (section === 'shootInfo' && field === 'concepts') {
                (newState.shootInfo as any).costumes = value;
            }

            return newState;
        });
    };

    useEffect(() => {
        if (isOpen) {
            if (pkg) {
                const deepCopiedPkg = JSON.parse(JSON.stringify(pkg));

                // Initialize salaryConfig if missing or old format (Backwards compatibility logic enhanced)
                if (!deepCopiedPkg.salaryConfig || typeof deepCopiedPkg.salaryConfig.saleRate === 'number') {
                    // Use GLOBAL rules from context, fallback to initial if missing (shouldn't happen if context valid)
                    const rules = salaryRules || initialSalaryRules;

                    const saleRule = rules.sale.find(r => r.category === category);
                    const receptionRule = rules.reception.find(r => r.category === category);
                    const photoRule = rules.photo[category] as any;
                    const makeupRule = rules.makeup[category] as any;

                    // Helper to migrate or init
                    const initSalaryComponent = (existingRate?: number): any => ({
                        type: 'percent',
                        value: existingRate ?? 0,
                        paymentPhase: 'after_delivery'
                    });

                    // Preserve existing values if they were just flat numbers (migration)
                    const existingSale = deepCopiedPkg.salaryConfig?.saleRate;
                    const existingReception = deepCopiedPkg.salaryConfig?.receptionRate;

                    deepCopiedPkg.salaryConfig = {
                        sale: initSalaryComponent(existingSale ?? saleRule?.value),
                        reception: initSalaryComponent(existingReception ?? receptionRule?.value),
                        photo: {
                            perConcept: photoRule?.perConcept || 0,
                            perPhoto: (typeof photoRule?.perPhoto === 'object' ? photoRule.perPhoto.baseRate : photoRule?.perPhoto) || 0
                        },
                        makeup: {
                            studio: {
                                firstConcept: makeupRule?.studio?.firstConcept || 0,
                                nextConcept: makeupRule?.studio?.nextConcept || 0
                            },
                            eventDay: {
                                base: makeupRule?.eventDay?.base || 0,
                                travelFeePerKm: makeupRule?.eventDay?.travelFeePerKm || 0
                            },
                            family: { bigGirl: 0, littleGirl: 0 }
                        }
                    };
                }

                // Ensure freelancer/apprentice exist and follow structure
                const ensureConfig = (config: any) => {
                    if (!config) return { ...deepCopiedPkg.salaryConfig, sale: { type: 'percent', value: 0, paymentPhase: 'after_delivery' }, reception: { type: 'percent', value: 0, paymentPhase: 'after_delivery' } };
                    return config;
                };

                if (!deepCopiedPkg.freelancerSalaryConfig) deepCopiedPkg.freelancerSalaryConfig = ensureConfig(null);
                if (!deepCopiedPkg.apprenticeSalaryConfig) deepCopiedPkg.apprenticeSalaryConfig = ensureConfig(null);

                setFormData(deepCopiedPkg);

                // Initialize groups for existing prints
                const initialGroups: Record<string, PrintProductGroup | ''> = {};
                if (deepCopiedPkg.productInfo?.includedPrints) {
                    deepCopiedPkg.productInfo.includedPrints.forEach((print: IncludedPrintProduct) => {
                        // UPDATED: Use dynamic printProducts
                        const productDetails = printProducts.find(p => p.id === print.productId);
                        initialGroups[print.id] = productDetails ? productDetails.group : '';
                    });
                }
                setPrintRowGroups(initialGroups);
                setIsCustomizingDisplay(!!deepCopiedPkg.displayConfig);

            } else {
                // NEW PACKAGE: Use GLOBAL rules from context
                const rules = salaryRules || initialSalaryRules;

                const saleRule = rules.sale.find(r => r.category === category);
                const receptionRule = rules.reception.find(r => r.category === category);
                const photoRule = rules.photo[category] as any; // Cast as existing type might be Partial
                const makeupRule = rules.makeup[category] as any;

                setFormData({
                    // ... existing defaults
                    id: '',
                    packageCode: '',
                    category,
                    name: '',
                    description: '',
                    originalPrice: undefined,
                    salePrice: 0,
                    involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
                    shootInfo: { duration: 0, concepts: category !== 'Kỷ yếu' ? 1 : undefined, costumes: category !== 'Kỷ yếu' ? 1 : undefined },
                    productInfo: { editedPhotos: 10, includedPrints: [] },
                    eventDays: {},
                    salaryConfig: {
                        sale: { type: 'percent', value: saleRule?.value || 5, paymentPhase: 'after_delivery' },
                        reception: { type: 'percent', value: receptionRule?.value || 3, paymentPhase: 'after_delivery' },
                        photo: {
                            perConcept: (photoRule?.perConcept ?? 0),
                            perPhoto: (typeof photoRule?.perPhoto === 'object' ? photoRule.perPhoto.baseRate : photoRule?.perPhoto) || 0
                        },
                        makeup: {
                            studio: {
                                firstConcept: makeupRule?.studio?.firstConcept ?? 0,
                                nextConcept: makeupRule?.studio?.nextConcept ?? 0
                            },
                            eventDay: {
                                base: makeupRule?.eventDay?.base ?? 0,
                                travelFeePerKm: makeupRule?.eventDay?.travelFeePerKm ?? 0
                            },
                            family: { bigGirl: 0, littleGirl: 0 }
                        }
                    },
                    freelancerSalaryConfig: {
                        sale: { type: 'percent', value: 0, paymentPhase: 'after_delivery' },
                        reception: { type: 'percent', value: 0, paymentPhase: 'after_delivery' },
                        photo: { perConcept: 0, perPhoto: 0 },
                        makeup: { studio: { firstConcept: 0, nextConcept: 0 }, eventDay: { base: 0, travelFeePerKm: 0 }, family: { bigGirl: 0, littleGirl: 0 } }
                    },
                    apprenticeSalaryConfig: {
                        sale: { type: 'percent', value: 0, paymentPhase: 'after_delivery' },
                        reception: { type: 'percent', value: 0, paymentPhase: 'after_delivery' },
                        photo: { perConcept: 0, perPhoto: 0 },
                        makeup: { studio: { firstConcept: 0, nextConcept: 0 }, eventDay: { base: 0, travelFeePerKm: 0 }, family: { bigGirl: 0, littleGirl: 0 } }
                    }
                });
                setPrintRowGroups({});
                setIsCustomizingDisplay(false);
            }
        }
    }, [pkg, category, isOpen, salaryRules]);

    const handlePrintChange = (index: number, field: keyof IncludedPrintProduct, value: string | number) => {
        const newPrints = [...formData.productInfo.includedPrints];
        (newPrints[index] as any)[field] = value;
        handleInfoChange('productInfo', 'includedPrints', newPrints);
    };

    const addPrint = () => {
        const newPrintId = `pr${Date.now()}`;
        const newPrint = { id: newPrintId, productId: '', name: '', quantity: 1 };
        handleInfoChange('productInfo', 'includedPrints', [...formData.productInfo.includedPrints, newPrint]);
        setPrintRowGroups(prev => ({ ...prev, [newPrintId]: '' }));
    };

    const removePrint = (index: number) => {
        const printToRemove = formData.productInfo.includedPrints[index];
        const newPrints = formData.productInfo.includedPrints.filter((_, i) => i !== index);
        handleInfoChange('productInfo', 'includedPrints', newPrints);
        if (printToRemove) {
            setPrintRowGroups(prev => {
                const newGroups = { ...prev };
                delete newGroups[printToRemove.id];
                return newGroups;
            });
        }
    };

    const handleTeamToggle = (team: Team) => {
        setFormData(prev => {
            if (!prev) return null;
            const currentTeams = prev.involvedTeams || [];
            const newTeams = currentTeams.includes(team)
                ? currentTeams.filter(t => t !== team)
                : [...currentTeams, team];
            return { ...prev, involvedTeams: newTeams };
        });
    };

    const toggleEventDay = (day: 'engagement' | 'wedding') => {
        setFormData(prev => {
            if (!prev) return null;
            const newEventDays = { ...prev.eventDays };
            if (newEventDays[day]) {
                delete newEventDays[day];
            } else {
                if (day === 'engagement') {
                    newEventDays.engagement = { photography: false, makeupSessions: 1, makeupLocation: 'Tại studio', maxTravelDistance: 0, brideAoDai: 1, groomAoDai: 1, groomsmenAoDai: 0, bridesmaidsAoDai: 0 };
                } else {
                    newEventDays.wedding = { photography: false, makeupSessions: 1, makeupLocation: 'Tại studio', maxTravelDistance: 0, brideDress: 1, groomSuit: 1 };
                }
            }
            return { ...prev, eventDays: newEventDays };
        });
    };

    const handleEventDayChange = (day: 'engagement' | 'wedding', field: string, value: string | number | boolean) => {
        setFormData(prev => {
            if (!prev || !prev.eventDays || !prev.eventDays[day]) return null;
            const newEventDays = { ...prev.eventDays };
            (newEventDays[day] as any)[field] = value;
            return { ...prev, eventDays: newEventDays };
        });
    };

    // PSC Config Handler
    const handlePscConfigChange = (field: keyof PSCConfig, value: any) => {
        setFormData(prev => {
            if (!prev) return null;
            return {
                ...prev,
                pscConfig: {
                    ...(prev.pscConfig || { photoCount: 1, structure: 'wedding' }),
                    [field]: value
                }
            };
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Validation
        if (!formData?.shootInfo.duration || formData.shootInfo.duration <= 0) {
            alert("Vui lòng nhập thời gian chụp hợp lệ (lớn hơn 0).");
            return;
        }

        onSave(formData);
    };

    const isEditing = !!pkg;
    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const fieldsetClassName = "border border-app p-4 rounded-md space-y-4";
    const legendClassName = "text-sm font-semibold text-app-secondary px-1";
    const checkboxLabelClass = "flex items-center space-x-2 cursor-pointer p-1 rounded hover:bg-app-hover text-sm text-app-secondary";

    if (!isOpen) return null;
    if (!formData) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={isEditing ? onClose : undefined}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-4xl m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app flex justify-between items-center">
                        <h3 className="text-xl font-bold text-app-primary">{isEditing ? 'Chỉnh Sửa' : 'Thêm'} Gói {category}</h3>
                        <div className="flex bg-gray-100 rounded-lg p-1">
                            <button
                                type="button"
                                onClick={() => setActiveTab('info')}
                                className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${activeTab === 'info' ? 'bg-white shadow text-[var(--color-accent-600)]' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Cấu hình
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('display')}
                                className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${activeTab === 'display' ? 'bg-white shadow text-[var(--color-accent-600)]' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Hiển thị Bảng giá
                            </button>
                        </div>
                    </div>

                    <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                        {activeTab === 'info' ? (
                            <>
                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Thông tin chung</legend>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label htmlFor="id" className={labelClass}>ID Gói (Duy nhất)</label>
                                            <input id="id" type="text" value={formData.id} onChange={e => handleValueChange('id', e.target.value)} className={inputClass} required />
                                        </div>
                                        <div className="md:col-span-2 flex gap-4">
                                            <div className="w-1/3">
                                                <label htmlFor="packageCode" className={labelClass}>Mã Gói (2 ký tự)</label>
                                                <input
                                                    id="packageCode"
                                                    type="text"
                                                    maxLength={2}
                                                    value={formData.packageCode || ''}
                                                    onChange={e => handleValueChange('packageCode', e.target.value.toUpperCase())}
                                                    className={`${inputClass} uppercase`}
                                                    placeholder="VD: CD"
                                                />
                                            </div>
                                            <div className="w-2/3">
                                                <label htmlFor="name" className={labelClass}>Tên Gói</label>
                                                <input id="name" type="text" value={formData.name} onChange={e => handleValueChange('name', e.target.value)} className={inputClass} required />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="originalPrice" className={labelClass}>Giá gốc (hiển thị)</label>
                                            <CurrencyInput value={formData.originalPrice !== undefined ? String(formData.originalPrice) : ''} onChange={val => handleValueChange('originalPrice', val ? Number(val) : undefined)} />
                                        </div>
                                        <div>
                                            <label htmlFor="salePrice" className={labelClass}>Giá bán (áp dụng)</label>
                                            <CurrencyInput value={formData.salePrice !== undefined ? String(formData.salePrice) : ''} onChange={val => handleValueChange('salePrice', val ? Number(val) : undefined)} />
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="description" className={labelClass}>Mô tả gói</label>
                                        <textarea id="description" value={formData.description || ''} onChange={e => handleValueChange('description', e.target.value)} rows={3} className={inputClass}></textarea>
                                    </div>
                                </fieldset>

                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Nhân sự phụ trách</legend>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-x-4 gap-y-2">
                                        {(() => {
                                            // Use enabledSalaryTeams from rules, falling back to TEAMS if empty (legacy support)
                                            const availableTeams = salaryRules.enabledSalaryTeams && salaryRules.enabledSalaryTeams.length > 0
                                                ? salaryRules.enabledSalaryTeams
                                                : TEAMS.filter(t => t !== 'Administrator');

                                            return availableTeams.map(team => (
                                                <label key={team} className={checkboxLabelClass}>
                                                    <input type="checkbox" checked={formData.involvedTeams.includes(team)} onChange={() => handleTeamToggle(team)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                    <span>{TEAM_TRANSLATIONS[team] || team}</span>
                                                </label>
                                            ));
                                        })()}
                                    </div>
                                </fieldset>



                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Thông tin hôm chụp</legend>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div>
                                            <label htmlFor="duration" className={labelClass}>Thời gian chụp (giờ)</label>
                                            <input
                                                id="duration"
                                                type="number"
                                                min="0.5"
                                                step="0.5"
                                                value={formData.shootInfo.duration}
                                                onChange={e => handleInfoChange('shootInfo', 'duration', Number(e.target.value))}
                                                className={inputClass}
                                                required
                                            />
                                        </div>
                                        {formData.category !== 'Kỷ yếu' && (
                                            <>
                                                <div>
                                                    <label htmlFor="concepts" className={labelClass}>Số concept</label>
                                                    <input
                                                        id="concepts"
                                                        type="number"
                                                        min="1"
                                                        value={formData.shootInfo.concepts || 1}
                                                        onChange={e => handleInfoChange('shootInfo', 'concepts', Number(e.target.value))}
                                                        className={inputClass}
                                                    />
                                                </div>
                                                <div>
                                                    <label htmlFor="costumes" className={labelClass}>Số lượng trang phục</label>
                                                    <input
                                                        id="costumes"
                                                        type="number"
                                                        min="1"
                                                        value={formData.shootInfo.costumes || 1}
                                                        onChange={e => handleInfoChange('shootInfo', 'costumes', Number(e.target.value))}
                                                        className={inputClass}
                                                    />
                                                </div>
                                            </>
                                        )}
                                        {formData.category === 'Gia đình' && (
                                            <div><label htmlFor="maxMembers" className={labelClass}>Số thành viên tối đa</label><input id="maxMembers" type="number" value={formData.shootInfo.maxMembers || ''} onChange={e => handleInfoChange('shootInfo', 'maxMembers', Number(e.target.value))} className={inputClass} /></div>
                                        )}
                                    </div>

                                    {/* NEW: LOCATION TYPE */}
                                    <div className="mt-4 pt-4 border-t border-app border-dashed">
                                        <label className={labelClass}>Địa điểm chụp mặc định</label>
                                        <div className="flex flex-wrap items-center gap-6 mt-2">
                                            <label className={checkboxLabelClass}>
                                                <input type="radio"
                                                    name="locationType"
                                                    value="studio"
                                                    checked={formData.locationType !== 'other'} // Default to studio if null
                                                    onChange={() => handleValueChange('locationType', 'studio')}
                                                    className="h-4 w-4 text-[var(--color-accent-600)]"
                                                />
                                                <span>Tại Studio (Mặc định)</span>
                                            </label>
                                            <label className={checkboxLabelClass}>
                                                <input type="radio"
                                                    name="locationType"
                                                    value="other"
                                                    checked={formData.locationType === 'other'}
                                                    onChange={() => handleValueChange('locationType', 'other')}
                                                    className="h-4 w-4 text-[var(--color-accent-600)]"
                                                />
                                                <span>Địa điểm khác</span>
                                            </label>
                                        </div>
                                        {formData.locationType === 'other' && (
                                            <div className="mt-2">
                                                <input
                                                    type="text"
                                                    className={inputClass}
                                                    placeholder="Nhập tên địa điểm (VD: Phim trường Santorini,...)"
                                                    value={formData.defaultLocation || ''}
                                                    onChange={e => handleValueChange('defaultLocation', e.target.value)}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </fieldset>

                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Hạng mục sản phẩm</legend>
                                    <div><label htmlFor="editedPhotos" className={labelClass}>Số lượng ảnh sửa</label><input id="editedPhotos" type="number" value={formData.productInfo.editedPhotos} onChange={e => handleInfoChange('productInfo', 'editedPhotos', Number(e.target.value))} className={inputClass} /></div>
                                    <div>
                                        <label className={labelClass}>Sản phẩm in đi kèm</label>
                                        <div className="space-y-3">
                                            {formData.productInfo.includedPrints.map((print, index) => (
                                                <div key={print.id} className="grid grid-cols-12 gap-2 items-center">
                                                    <select
                                                        value={printRowGroups[print.id] || ''}
                                                        onChange={e => {
                                                            const newGroup = e.target.value as PrintProductGroup;
                                                            setPrintRowGroups(prev => ({ ...prev, [print.id]: newGroup }));
                                                            handlePrintChange(index, 'name', ''); // Reset product name
                                                            handlePrintChange(index, 'productId', '');
                                                        }}
                                                        className={`${inputClass} col-span-4`}
                                                    >
                                                        <option value="">-- Chọn loại SP --</option>
                                                        {/* UPDATED: Use dynamicGroups */}
                                                        {dynamicGroups.map(g => <option key={g} value={g}>{g}</option>)}
                                                    </select>

                                                    <div className="relative col-span-5">
                                                        <input
                                                            type="text"
                                                            placeholder="-- Chọn sản phẩm --"
                                                            value={print.name}
                                                            onChange={e => handlePrintChange(index, 'name', e.target.value)}
                                                            onFocus={() => setActivePrintSuggestion(index)}
                                                            onBlur={() => setTimeout(() => setActivePrintSuggestion(null), 150)} // Delay to allow click
                                                            className={inputClass}
                                                            disabled={!printRowGroups[print.id]}
                                                            autoComplete="off"
                                                        />
                                                        {activePrintSuggestion === index && printRowGroups[print.id] && (
                                                            <div className="absolute z-10 w-full bg-app-card border border-app rounded-md shadow-lg mt-1 max-h-48 overflow-y-auto">
                                                                <ul className="py-1">
                                                                    {/* UPDATED: Use dynamic printProducts */}
                                                                    {printProducts
                                                                        .filter(p => normalizeGroupName(p.group || '') === printRowGroups[print.id] && p.name.toLowerCase().includes(print.name.toLowerCase()))
                                                                        .map(p => (
                                                                            <li
                                                                                key={p.id}
                                                                                className="px-3 py-2 text-sm text-app-secondary cursor-pointer hover:bg-app-hover"
                                                                                onClick={() => {
                                                                                    handlePrintChange(index, 'productId', p.id);
                                                                                    handlePrintChange(index, 'name', p.name);
                                                                                    setActivePrintSuggestion(null); // Hide on select
                                                                                }}
                                                                            >
                                                                                {p.name}
                                                                            </li>
                                                                        ))
                                                                    }
                                                                </ul>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <input
                                                        type="number"
                                                        placeholder="SL"
                                                        value={print.quantity}
                                                        onChange={e => handlePrintChange(index, 'quantity', Number(e.target.value))}
                                                        className={`${inputClass} col-span-2 text-center`}
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() => removePrint(index)}
                                                        className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-md col-span-1 flex justify-center"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                        <button type="button" onClick={addPrint} className="mt-3 text-sm text-[var(--color-accent-600)] hover:underline">+ Thêm sản phẩm in</button>
                                    </div>
                                </fieldset>

                                {formData.category === 'Cưới Studio' && (
                                    <fieldset className={fieldsetClassName}>
                                        <legend className={legendClassName}>Quà tặng ngày tổ chức</legend>
                                        <div className="space-y-4">
                                            <fieldset className={`${fieldsetClassName} !p-3 !border-dashed`}>
                                                <legend className="text-sm font-semibold text-app-secondary px-1 flex items-center">
                                                    <input type="checkbox" checked={!!formData.eventDays?.engagement} onChange={() => toggleEventDay('engagement')} className="h-4 w-4 mr-2 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                    <span>Dịch vụ Ngày Ăn Hỏi</span>
                                                </legend>
                                                {formData.eventDays?.engagement && (
                                                    <>
                                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                                                            <div><label className={labelClass}>Số lượt Makeup</label><input type="number" value={formData.eventDays.engagement.makeupSessions} onChange={e => handleEventDayChange('engagement', 'makeupSessions', Number(e.target.value))} className={inputClass} /></div>
                                                            <div><label className={labelClass}>Áo dài CD</label><input type="number" value={formData.eventDays.engagement.brideAoDai} onChange={e => handleEventDayChange('engagement', 'brideAoDai', Number(e.target.value))} className={inputClass} /></div>
                                                            <div><label className={labelClass}>Áo dài CR</label><input type="number" value={formData.eventDays.engagement.groomAoDai} onChange={e => handleEventDayChange('engagement', 'groomAoDai', Number(e.target.value))} className={inputClass} /></div>
                                                            <div><label className={labelClass}>Áo dài bê lễ Nam</label><input type="number" value={formData.eventDays.engagement.groomsmenAoDai} onChange={e => handleEventDayChange('engagement', 'groomsmenAoDai', Number(e.target.value))} className={inputClass} /></div>
                                                            <div><label className={labelClass}>Áo dài bê lễ Nữ</label><input type="number" value={formData.eventDays.engagement.bridesmaidsAoDai} onChange={e => handleEventDayChange('engagement', 'bridesmaidsAoDai', Number(e.target.value))} className={inputClass} /></div>
                                                            <label className={checkboxLabelClass}><input type="checkbox" checked={formData.eventDays.engagement.photography} onChange={e => handleEventDayChange('engagement', 'photography', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" /><span>Chụp ảnh</span></label>
                                                        </div>
                                                        {formData.eventDays.engagement.makeupSessions > 0 && (
                                                            <div className="mt-4 pt-4 border-t border-app border-dashed grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                <div>
                                                                    <label className={labelClass}>Địa điểm Makeup</label>
                                                                    <div className="flex items-center space-x-6">
                                                                        <label className={checkboxLabelClass}>
                                                                            <input type="radio" value="Tại studio" name="engagementMakeupLocation" checked={formData.eventDays.engagement.makeupLocation === 'Tại studio'} onChange={() => handleEventDayChange('engagement', 'makeupLocation', 'Tại studio')} className="h-4 w-4 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                                            <span>Tại studio</span>
                                                                        </label>
                                                                        <label className={checkboxLabelClass}>
                                                                            <input type="radio" value="Tại nhà" name="engagementMakeupLocation" checked={formData.eventDays.engagement.makeupLocation === 'Tại nhà'} onChange={() => handleEventDayChange('engagement', 'makeupLocation', 'Tại nhà')} className="h-4 w-4 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                                            <span>Tại nhà</span>
                                                                        </label>
                                                                    </div>
                                                                </div>
                                                                {formData.eventDays.engagement.makeupLocation === 'Tại nhà' && (
                                                                    <div>
                                                                        <label htmlFor="engagementMaxTravel" className={labelClass}>Khoảng cách tối đa (km)</label>
                                                                        <input id="engagementMaxTravel" type="number" value={formData.eventDays.engagement.maxTravelDistance || ''} onChange={e => handleEventDayChange('engagement', 'maxTravelDistance', Number(e.target.value))} className={inputClass} placeholder="VD: 20" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </fieldset>

                                            <fieldset className={`${fieldsetClassName} !p-3 !border-dashed`}>
                                                <legend className="text-sm font-semibold text-app-secondary px-1 flex items-center">
                                                    <input type="checkbox" checked={!!formData.eventDays?.wedding} onChange={() => toggleEventDay('wedding')} className="h-4 w-4 mr-2 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                    <span>Dịch vụ Ngày Cưới</span>
                                                </legend>
                                                {formData.eventDays?.wedding && (
                                                    <>
                                                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-2">
                                                            <div><label className={labelClass}>Số lượt Makeup</label><input type="number" value={formData.eventDays.wedding.makeupSessions} onChange={e => handleEventDayChange('wedding', 'makeupSessions', Number(e.target.value))} className={inputClass} /></div>
                                                            <div><label className={labelClass}>Váy cô dâu</label><input type="number" value={formData.eventDays.wedding.brideDress} onChange={e => handleEventDayChange('wedding', 'brideDress', Number(e.target.value))} className={inputClass} /></div>
                                                            <div><label className={labelClass}>Vest chú rể</label><input type="number" value={formData.eventDays.wedding.groomSuit} onChange={e => handleEventDayChange('wedding', 'groomSuit', Number(e.target.value))} className={inputClass} /></div>
                                                            <label className={`${checkboxLabelClass} col-span-2 md:col-span-1`}><input type="checkbox" checked={formData.eventDays.wedding.photography} onChange={e => handleEventDayChange('wedding', 'photography', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" /><span>Chụp ảnh</span></label>
                                                        </div>

                                                        {/* --- New Field: Max Dress Price --- */}
                                                        {formData.eventDays.wedding.brideDress > 0 && (
                                                            <div className="mt-2">
                                                                <label className={labelClass}>Giá trị váy tối đa (VND)</label>
                                                                <CurrencyInput
                                                                    value={String(formData.eventDays.wedding.maxBrideDressValue || '')}
                                                                    onChange={val => handleEventDayChange('wedding', 'maxBrideDressValue', Number(val))}
                                                                    className={inputClass}
                                                                    placeholder="VD: 5.000.000"
                                                                />
                                                                <p className="text-xs text-app-secondary mt-1">Nếu chọn váy giá trị cao hơn, khách sẽ trả phí chênh lệch (Lễ tân hưởng 8% phí này).</p>
                                                            </div>
                                                        )}

                                                        {formData.eventDays.wedding.makeupSessions > 0 && (
                                                            <div className="mt-4 pt-4 border-t border-app border-dashed grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                <div>
                                                                    <label className={labelClass}>Địa điểm Makeup</label>
                                                                    <div className="flex items-center space-x-6">
                                                                        <label className={checkboxLabelClass}>
                                                                            <input type="radio" value="Tại studio" name="weddingMakeupLocation" checked={formData.eventDays.wedding.makeupLocation === 'Tại studio'} onChange={() => handleEventDayChange('wedding', 'makeupLocation', 'Tại studio')} className="h-4 w-4 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                                            <span>Tại studio</span>
                                                                        </label>
                                                                        <label className={checkboxLabelClass}>
                                                                            <input type="radio" value="Tại nhà" name="weddingMakeupLocation" checked={formData.eventDays.wedding.makeupLocation === 'Tại nhà'} onChange={() => handleEventDayChange('wedding', 'makeupLocation', 'Tại nhà')} className="h-4 w-4 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                                            <span>Tại nhà</span>
                                                                        </label>
                                                                    </div>
                                                                </div>
                                                                {formData.eventDays.wedding.makeupLocation === 'Tại nhà' && (
                                                                    <div>
                                                                        <label htmlFor="weddingMaxTravel" className={labelClass}>Khoảng cách tối đa (km)</label>
                                                                        <input id="weddingMaxTravel" type="number" value={formData.eventDays.wedding.maxTravelDistance || ''} onChange={e => handleEventDayChange('wedding', 'maxTravelDistance', Number(e.target.value))} className={inputClass} placeholder="VD: 50" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </fieldset>
                                        </div>
                                    </fieldset>
                                )}

                                {/* PSC (Phóng Sự Cưới) Configuration */}
                                {formData.category === 'PSC' && (
                                    <fieldset className={fieldsetClassName}>
                                        <legend className={legendClassName}>Cấu hình Phóng Sự Cưới (PSC)</legend>
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className={labelClass}>Cấu trúc sự kiện</label>
                                                    <select
                                                        value={formData.pscConfig?.structure || 'wedding'}
                                                        onChange={e => handlePscConfigChange('structure', e.target.value)}
                                                        className={inputClass}
                                                    >
                                                        <option value="engagement">Ngày Ăn hỏi</option>
                                                        <option value="wedding">Ngày Cưới</option>
                                                        <option value="combined">Ăn hỏi + Cưới (chung)</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className={labelClass}>Số lượng thợ chụp</label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="5"
                                                        value={formData.pscConfig?.photoCount || 1}
                                                        onChange={e => handlePscConfigChange('photoCount', Math.min(5, Math.max(1, Number(e.target.value))))}
                                                        className={inputClass}
                                                    />
                                                    <p className="text-xs text-app-secondary mt-1">Số thợ chụp phụ trách (1-5). Khi tạo HĐ sẽ yêu cầu chọn đủ số thợ này.</p>
                                                </div>
                                            </div>
                                            <div>
                                                <label className={labelClass}>Ghi chú báo giá</label>
                                                <textarea
                                                    value={formData.pscConfig?.quotationNote || ''}
                                                    onChange={e => handlePscConfigChange('quotationNote', e.target.value)}
                                                    rows={3}
                                                    placeholder="Ghi chú hiển thị trên bảng báo giá cho khách hàng..."
                                                    className={inputClass}
                                                />
                                            </div>
                                        </div>
                                    </fieldset>
                                )}

                                <div className="space-y-4 animate-fadeIn">
                                    <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg">
                                        <h4 className="font-bold text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                                <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-1.72 6.97a.75.75 0 10-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 101.06 1.06L12 13.06l1.72 1.72a.75.75 0 101.06-1.06L13.06 12l1.72-1.72a.75.75 0 10-1.06-1.06L12 10.94l-1.72-1.72zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75z" clipRule="evenodd" />
                                            </svg>
                                            ĐANG ÁP DỤNG CẤU HÌNH LƯƠNG CHUNG
                                        </h4>
                                        <p className="text-sm text-blue-700 dark:text-blue-400 mb-4">
                                            Gói dịch vụ này sẽ tự động áp dụng cấu hình lương của nhóm <strong>{formData.category}</strong>.
                                            Để thay đổi, vui lòng truy cập <strong>Cài đặt &gt; Cấu hình Lương</strong>.
                                        </p>

                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div className="bg-white dark:bg-gray-800 p-3 rounded border border-blue-100 dark:border-gray-700">
                                                <span className="block text-xs font-bold text-gray-500 uppercase">Lương Sale</span>
                                                <span className="font-medium">
                                                    {(() => {
                                                        const rule = salaryRules.sale.find(r => r.category === formData.category);
                                                        if (!rule) return 'N/A';

                                                        if (rule.type === 'percent') {
                                                            if (rule.percentRules && rule.percentRules.length > 0) {
                                                                const totalPercent = rule.percentRules.reduce((acc: number, r: any) => acc + (r.percent || 0), 0);
                                                                const detailText = rule.percentRules.map((r: any) => `${r.percent}%`).join(' + ');
                                                                return <span title={`Chi tiết: ${detailText}`}>{totalPercent}% <span className="text-[10px] text-gray-400 font-normal">({rule.percentRules.length} mức)</span></span>;
                                                            }
                                                            return `${rule.value}%`;
                                                        }
                                                        return 'Theo cấu hình gói';
                                                    })()}
                                                </span>
                                            </div>
                                            <div className="bg-white dark:bg-gray-800 p-3 rounded border border-blue-100 dark:border-gray-700">
                                                <span className="block text-xs font-bold text-gray-500 uppercase">Lương Lễ Tân</span>
                                                <span className="font-medium">
                                                    {(() => {
                                                        const rule = salaryRules.reception.find(r => r.category === formData.category);
                                                        if (!rule) return 'N/A';

                                                        if (rule.type === 'percent') {
                                                            if (rule.percentRules && rule.percentRules.length > 0) {
                                                                const totalPercent = rule.percentRules.reduce((acc: number, r: any) => acc + (r.percent || 0), 0);
                                                                const detailText = rule.percentRules.map((r: any) => `${r.percent}%`).join(' + ');
                                                                return <span title={`Chi tiết: ${detailText}`}>{totalPercent}% <span className="text-[10px] text-gray-400 font-normal">({rule.percentRules.length} mức)</span></span>;
                                                            }
                                                            return `${rule.value}%`;
                                                        }
                                                        return 'Theo cấu hình gói';
                                                    })()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Fixed Team Salaries - Relocated Here */}
                                {(() => {
                                    const teamsWithFixedSalary: Team[] = [];

                                    // Iterate involved teams to find those configured with 'amount'
                                    formData.involvedTeams.forEach(teamName => {
                                        let ruleType = 'percent';

                                        if (teamName === 'Sale') {
                                            const rule = salaryRules.sale.find(r => r.category === category);
                                            if (rule) ruleType = rule.type;
                                        } else if (teamName === 'Lễ Tân') {
                                            const rule = salaryRules.reception.find(r => r.category === category);
                                            if (rule) ruleType = rule.type;
                                        } else if (teamName === 'Photo') {
                                            const rule = salaryRules.photo?.[category];
                                            if (rule?.type === 'fixed') ruleType = 'amount';
                                        } else if (teamName === 'Makeup') {
                                            const rule = salaryRules.makeup?.[category];
                                            if (rule?.type === 'fixed') ruleType = 'amount';
                                        } else {
                                            // Dynamic / Other teams logic
                                            // Look up in customTeams using exact name matching
                                            const teamRules = salaryRules.customTeams?.[teamName];
                                            if (Array.isArray(teamRules)) {
                                                const rule = teamRules.find((r: any) => r.category === category);
                                                if (rule) ruleType = rule.type || 'percent';
                                            }
                                        }

                                        if (ruleType === 'amount') {
                                            teamsWithFixedSalary.push(teamName as Team);
                                        }
                                    });

                                    if (teamsWithFixedSalary.length === 0) return null;

                                    return (
                                        <fieldset className={`${fieldsetClassName} bg-green-50 dark:bg-green-900/20 border-green-200`}>
                                            <legend className={`${legendClassName} text-green-700 dark:text-green-300 flex items-center gap-2`}>
                                                <span className="bg-green-100 text-green-800 text-[10px] px-2 py-0.5 rounded-full uppercase">Cố định</span>
                                                Lương cố định theo gói
                                            </legend>
                                            <p className="text-xs text-green-600 dark:text-green-400 mb-3 italic">
                                                Các team dưới đây được cấu hình nhận lương cố định (thay vì %). Nhập số tiền cụ thể cho gói này:
                                            </p>
                                            {teamsWithFixedSalary.map(team => (
                                                <div key={team} className="mb-4">
                                                    <label className={`${labelClass} mb-2`}>{TEAM_TRANSLATIONS[team] || team}</label>
                                                    {staffRanks.length > 0 ? (
                                                        <div className="space-y-2">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-xs text-gray-500 min-w-[80px] font-medium">Mặc định</span>
                                                                <div className="flex-1">
                                                                    <CurrencyInput
                                                                        value={formData.fixedTeamSalaries?.[team] !== undefined ? String(typeof formData.fixedTeamSalaries[team] === 'object' ? (formData.fixedTeamSalaries[team] as any).total : formData.fixedTeamSalaries[team]) : ''}
                                                                        onChange={val => {
                                                                            setFormData(prev => {
                                                                                if (!prev) return null;
                                                                                return {
                                                                                    ...prev,
                                                                                    fixedTeamSalaries: {
                                                                                        ...prev.fixedTeamSalaries,
                                                                                        [team]: val ? Number(val) : 0
                                                                                    }
                                                                                };
                                                                            });
                                                                        }}
                                                                        placeholder="0"
                                                                    />
                                                                </div>
                                                            </div>
                                                            {staffRanks.map(rank => (
                                                                <div key={rank.id} className="flex items-center gap-2">
                                                                    <span className="text-xs min-w-[80px] font-bold flex items-center gap-1">
                                                                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: rank.color || '#3B82F6' }}></span>
                                                                        {rank.name}
                                                                    </span>
                                                                    <div className="flex-1">
                                                                        <CurrencyInput
                                                                            value={formData.rankFixedTeamSalaries?.[rank.id]?.[team] !== undefined ? String(formData.rankFixedTeamSalaries[rank.id][team]) : ''}
                                                                            onChange={val => {
                                                                                setFormData(prev => {
                                                                                    if (!prev) return null;
                                                                                    return {
                                                                                        ...prev,
                                                                                        rankFixedTeamSalaries: {
                                                                                            ...prev.rankFixedTeamSalaries,
                                                                                            [rank.id]: {
                                                                                                ...(prev.rankFixedTeamSalaries?.[rank.id] || {}),
                                                                                                [team]: val ? Number(val) : 0
                                                                                            }
                                                                                        }
                                                                                    };
                                                                                });
                                                                            }}
                                                                            placeholder="Mặc định"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <CurrencyInput
                                                            value={formData.fixedTeamSalaries?.[team] !== undefined ? String(formData.fixedTeamSalaries[team]) : ''}
                                                            onChange={val => {
                                                                setFormData(prev => {
                                                                    if (!prev) return null;
                                                                    return {
                                                                        ...prev,
                                                                        fixedTeamSalaries: {
                                                                            ...prev.fixedTeamSalaries,
                                                                            [team]: val ? Number(val) : 0
                                                                        }
                                                                    };
                                                                });
                                                            }}
                                                            placeholder="0"
                                                        />
                                                    )}
                                                </div>
                                            ))}
                                        </fieldset>
                                    );
                                })()}

                                {/* Estimated Costs Section */}
                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Chi phí & Lương (dự kiến)</legend>
                                    {calculatedCosts && formData.salePrice > 0 && (
                                        <div className="space-y-4 text-sm text-app-secondary">
                                            {/* Product Costs */}
                                            <div>
                                                <div className="flex justify-between font-semibold">
                                                    <span>
                                                        Chi phí sản phẩm in:
                                                        <span className="text-xs ml-2 text-gray-400">
                                                            ({(calculatedCosts.totalProductCost / calculatedCosts.totalCost * 100 || 0).toFixed(1)}% chi phí, {(calculatedCosts.totalProductCost / formData.salePrice * 100 || 0).toFixed(1)}% giá gói)
                                                        </span>
                                                    </span>
                                                    <span className="text-app-primary">{calculatedCosts.totalProductCost.toLocaleString('vi-VN')} đ</span>
                                                </div>
                                                {calculatedCosts.productCostDetails.length > 0 && (
                                                    <div className="pl-4 mt-1 space-y-1 text-xs border-l border-app ml-2">
                                                        {calculatedCosts.productCostDetails.map((item, index) => (
                                                            <div key={index} className="flex justify-between items-center">
                                                                <span className="truncate pr-2" title={item.name}>{item.quantity} x {item.name}</span>
                                                                <span className="font-mono text-right whitespace-nowrap">{item.totalCost.toLocaleString('vi-VN')} đ</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Employee Salaries */}
                                            <div className="pt-2 mt-2 border-t border-app">
                                                <p className="font-semibold mb-2">Lương nhân viên (Dự kiến theo cấu hình chung):</p>
                                                <div className="space-y-3">
                                                    {Object.entries(calculatedCosts.salaryDetails).map(([teamKey, teamData]) => {
                                                        const data = teamData as any;
                                                        if (data.total === 0) return null;
                                                        const teamNameMap: Record<string, string> = {
                                                            sale: 'Team Sale',
                                                            reception: 'Team Lễ tân',
                                                            makeup: 'Team Makeup',
                                                            photo: 'Team Photo',
                                                        };
                                                        const teamName = teamNameMap[teamKey] || teamKey;
                                                        return (
                                                            <div key={teamKey}>
                                                                <div className="flex justify-between font-semibold">
                                                                    <span>
                                                                        - {teamName}:
                                                                        <span className="text-xs ml-2 text-gray-400">
                                                                            ({(data.total / calculatedCosts.totalSalary * 100 || 0).toFixed(1)}% tổng lương)
                                                                        </span>
                                                                    </span>
                                                                    <span className="text-app-primary">{data.total.toLocaleString('vi-VN')} đ</span>
                                                                </div>
                                                                {data.components.length > 0 && (
                                                                    <div className="pl-4 mt-1 space-y-1 text-xs border-l border-app ml-2">
                                                                        {data.components.map((comp: any, index: number) => (
                                                                            <div key={index} className="flex justify-between items-center">
                                                                                <span className="pr-2">{comp.description} {comp.calculation && `(${comp.calculation})`}</span>
                                                                                <span className="font-mono text-right whitespace-nowrap">{comp.amount.toLocaleString('vi-VN')} đ</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Total Summary */}
                                            <div className="pt-3 mt-3 border-t-2 border-app">
                                                <div className="flex justify-between items-center text-base">
                                                    <span className="font-bold text-app-primary">Tổng chi phí ước tính:</span>
                                                    <span className="font-bold text-red-600">{calculatedCosts.totalCost.toLocaleString('vi-VN')} đ</span>
                                                </div>
                                                <div className="flex justify-between items-center text-base mt-2">
                                                    <span className="font-bold text-app-primary">Lợi nhuận dự kiến:</span>
                                                    <span className={`font-bold ${calculatedCosts.grossProfit >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                                        {calculatedCosts.grossProfit.toLocaleString('vi-VN')} đ
                                                        <span className="text-sm font-normal text-gray-500 ml-1">
                                                            ({(calculatedCosts.grossProfit / formData.salePrice * 100 || 0).toFixed(1)}%)
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </fieldset>
                            </>
                        ) : (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between bg-blue-50 p-4 rounded-lg border border-blue-100">
                                    <div>
                                        <h4 className="font-bold text-blue-800">Tùy chỉnh nội dung hiển thị</h4>
                                        <p className="text-sm text-blue-600 mt-1">Cho phép sửa văn bản hiển thị trên bảng giá mà không ảnh hưởng đến logic tính lương/chi phí.</p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            className="sr-only peer"
                                            checked={isCustomizingDisplay}
                                            onChange={e => {
                                                const checked = e.target.checked;
                                                setIsCustomizingDisplay(checked);
                                                if (checked && !formData.displayConfig) {
                                                    // Initialize with current generated values
                                                    setFormData(prev => prev ? ({
                                                        ...prev,
                                                        displayConfig: {
                                                            shootDetails: generateShootDetails(prev),
                                                            productDetails: generateProductDetails(prev),
                                                            eventDetails: [...generateEventDetails(prev, 'engagement'), ...generateEventDetails(prev, 'wedding')]
                                                        }
                                                    }) : null);
                                                } else if (!checked) {
                                                    // Clear config when disabled to fallback to auto-generated
                                                    setFormData(prev => {
                                                        if (!prev) return null;
                                                        const { displayConfig, ...rest } = prev;
                                                        return rest as ComboPackage;
                                                    });
                                                }
                                            }}
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* PREVIEW */}
                                    <div>
                                        <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
                                            <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded text-xs uppercase">Preview</span>
                                            Xem trước hiển thị
                                        </h4>
                                        <div className="transform scale-90 origin-top-left pointer-events-none">
                                            <ServiceCard
                                                pkg={formData}
                                                onSelect={() => { }}
                                                imageConfig={PREVIEW_IMAGE_CONFIG}
                                            />
                                        </div>
                                    </div>

                                    {/* EDITOR */}
                                    {isCustomizingDisplay && formData.displayConfig && (
                                        <div className="space-y-6">
                                            <div>
                                                <label className={labelClass}>Thông tin buổi chụp</label>
                                                <textarea
                                                    rows={4}
                                                    className={inputClass}
                                                    value={formData.displayConfig.shootDetails?.join('\n') || ''}
                                                    onChange={e => {
                                                        const lines = e.target.value.split('\n');
                                                        setFormData(prev => prev ? ({ ...prev, displayConfig: { ...prev.displayConfig, shootDetails: lines } }) : null);
                                                    }}
                                                    placeholder="Nhập mỗi dòng một ý..."
                                                />
                                                <p className="text-xs text-gray-500 mt-1">Mỗi dòng sẽ được hiển thị như một gạch đầu dòng.</p>
                                            </div>

                                            <div>
                                                <label className={labelClass}>Sản phẩm nhận được</label>
                                                <textarea
                                                    rows={4}
                                                    className={inputClass}
                                                    value={formData.displayConfig.productDetails?.join('\n') || ''}
                                                    onChange={e => {
                                                        const lines = e.target.value.split('\n');
                                                        setFormData(prev => prev ? ({ ...prev, displayConfig: { ...prev.displayConfig, productDetails: lines } }) : null);
                                                    }}
                                                    placeholder="Nhập mỗi dòng một ý..."
                                                />
                                            </div>

                                            {formData.category === 'Cưới Studio' && (
                                                <div>
                                                    <label className={labelClass}>Quà tặng / Sự kiện (Ăn hỏi + Cưới)</label>
                                                    <textarea
                                                        rows={6}
                                                        className={inputClass}
                                                        value={formData.displayConfig.eventDetails?.join('\n') || ''}
                                                        onChange={e => {
                                                            const lines = e.target.value.split('\n');
                                                            setFormData(prev => prev ? ({ ...prev, displayConfig: { ...prev.displayConfig, eventDetails: lines } }) : null);
                                                        }}
                                                        placeholder="Nhập mỗi dòng một ý..."
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="p-6 border-t border-app flex justify-end space-x-3 bg-gray-50 dark:bg-gray-800/50 rounded-b-lg">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent-500)] dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-accent-500)] transition-colors"
                        >
                            {isEditing ? 'Lưu Thay Đổi' : 'Tạo Gói Mới'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ComboPackageModal;
