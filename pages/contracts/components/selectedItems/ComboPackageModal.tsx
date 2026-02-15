




import React, { useState, useEffect } from 'react';
import { ComboPackage, ComboCategory, IncludedPrintProduct, Team, PrintProductGroup, PrintProduct } from '../../../../types';
import { TEAMS } from '../../../../constants';
import CurrencyInput from '../../../../components/CurrencyInput';
import { initialPrintProducts } from '../../../../data/pricing/printProducts';
import { useComboCostCalculator } from './useComboCostCalculator';

// --- Icons ---
const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);

const PRINT_PRODUCT_GROUPS: PrintProductGroup[] = ['Ảnh Phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];

interface ComboPackageModalProps {
    pkg: ComboPackage | null;
    category: ComboCategory;
    isOpen: boolean;
    onClose: () => void;
    onSave: (pkg: ComboPackage) => void;
}

const getPrintProductFullName = (product: PrintProduct) => {
    return product.name;
};

const ComboPackageModal: React.FC<ComboPackageModalProps> = ({ pkg, category, isOpen, onClose, onSave }) => {
    const [formData, setFormData] = useState<ComboPackage | null>(null);
    const [printRowGroups, setPrintRowGroups] = useState<Record<string, PrintProductGroup | ''>>({});
    const [activePrintSuggestion, setActivePrintSuggestion] = useState<number | null>(null);

    const calculatedCosts = useComboCostCalculator(formData);

    useEffect(() => {
        if (isOpen) {
            if (pkg) {
                const deepCopiedPkg = JSON.parse(JSON.stringify(pkg));
                setFormData(deepCopiedPkg);
                // Initialize groups for existing prints
                const initialGroups: Record<string, PrintProductGroup | ''> = {};
                deepCopiedPkg.productInfo.includedPrints.forEach((print: IncludedPrintProduct) => {
                    const productDetails = initialPrintProducts.find(p => p.id === print.productId);
                    initialGroups[print.id] = productDetails ? productDetails.group : '';
                });
                setPrintRowGroups(initialGroups);
            } else {
                const newShootInfo: any = { duration: 0 };
                 if (category !== 'Kỷ yếu') {
                    newShootInfo.concepts = 1;
                    newShootInfo.costumes = 1;
                }
                
                setFormData({
                    id: '',
                    category,
                    name: '',
                    description: '',
                    originalPrice: undefined,
                    salePrice: 0,
                    involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
                    shootInfo: newShootInfo,
                    productInfo: { editedPhotos: 10, includedPrints: [] },
                    eventDays: {},
                });
                setPrintRowGroups({}); // Reset for new package
            }
        }
    }, [pkg, category, isOpen]);
    
    if (!isOpen || !formData) return null;
    
    const handleValueChange = (field: keyof ComboPackage, value: any) => {
        setFormData(prev => prev ? { ...prev, [field]: value } : null);
    };

    const handleInfoChange = (section: 'shootInfo' | 'productInfo', field: string, value: any) => {
        setFormData(prev => {
            if (!prev) return null;
            const newState = { ...prev, [section]: { ...prev[section], [field]: value } };
            // Sync costumes with concepts
            if (section === 'shootInfo' && field === 'concepts') {
                (newState.shootInfo as any).costumes = value;
            }
            return newState;
        });
    };
    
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
                    newEventDays.wedding = { photography: false, makeupSessions: 1, makeupLocation: 'Tại studio', maxTravelDistance: 0, brideDress: 1, groomSuit: 1, maxBrideDressValue: 0 };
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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const isEditing = !!pkg;
    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const fieldsetClassName = "border border-app p-4 rounded-md space-y-4";
    const legendClassName = "text-sm font-semibold text-app-secondary px-1";
    const checkboxLabelClass = "flex items-center space-x-2 cursor-pointer p-1 rounded hover:bg-app-hover text-sm text-app-secondary";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={isEditing ? onClose : undefined}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-4xl m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                     <div className="p-6 border-b border-app">
                        <h3 className="text-xl font-bold text-app-primary">{isEditing ? 'Chỉnh Sửa' : 'Thêm'} Gói {category}</h3>
                    </div>
                    <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                        <fieldset className={fieldsetClassName}>
                            <legend className={legendClassName}>Thông tin chung</legend>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label htmlFor="id" className={labelClass}>Mã số gói</label>
                                    <input id="id" type="text" value={formData.id} onChange={e => handleValueChange('id', e.target.value)} className={inputClass} required/>
                                </div>
                                <div className="md:col-span-2">
                                    <label htmlFor="name" className={labelClass}>Tên Gói</label>
                                    <input id="name" type="text" value={formData.name} onChange={e => handleValueChange('name', e.target.value)} className={inputClass} required/>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="originalPrice" className={labelClass}>Giá gốc (hiển thị)</label>
                                    <CurrencyInput value={String(formData.originalPrice || '')} onChange={val => handleValueChange('originalPrice', Number(val) || undefined)} />
                                </div>
                                <div>
                                    <label htmlFor="salePrice" className={labelClass}>Giá bán (áp dụng)</label>
                                    <CurrencyInput value={String(formData.salePrice)} onChange={val => handleValueChange('salePrice', Number(val))} />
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
                                {TEAMS.map(team => (
                                    <label key={team} className={checkboxLabelClass}>
                                        <input type="checkbox" checked={formData.involvedTeams.includes(team)} onChange={() => handleTeamToggle(team)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                        <span>{team}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset className={fieldsetClassName}>
                            <legend className={legendClassName}>Thông tin hôm chụp</legend>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div><label htmlFor="duration" className={labelClass}>Thời gian chụp (giờ)</label><input id="duration" type="number" value={formData.shootInfo.duration} onChange={e => handleInfoChange('shootInfo', 'duration', Number(e.target.value))} className={inputClass} /></div>
                                {formData.category !== 'Kỷ yếu' && (
                                    <>
                                        <div><label htmlFor="concepts" className={labelClass}>Số concept</label><input id="concepts" type="number" value={formData.shootInfo.concepts || 1} onChange={e => handleInfoChange('shootInfo', 'concepts', Number(e.target.value))} className={inputClass} /></div>
                                        <div><label htmlFor="costumes" className={labelClass}>Số lượng trang phục</label><input id="costumes" type="number" value={formData.shootInfo.costumes || 1} onChange={e => handleInfoChange('shootInfo', 'costumes', Number(e.target.value))} className={inputClass} /></div>
                                    </>
                                )}
                                {formData.category === 'Gia đình' && (
                                    <div><label htmlFor="maxMembers" className={labelClass}>Số thành viên tối đa</label><input id="maxMembers" type="number" value={formData.shootInfo.maxMembers || ''} onChange={e => handleInfoChange('shootInfo', 'maxMembers', Number(e.target.value))} className={inputClass} /></div>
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
                                                {PRINT_PRODUCT_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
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
                                                            {initialPrintProducts
                                                                .filter(p => p.group === printRowGroups[print.id] && p.name.toLowerCase().includes(print.name.toLowerCase()))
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
                                                                <input id="engagementMaxTravel" type="number" value={formData.eventDays.engagement.maxTravelDistance || ''} onChange={e => handleEventDayChange('engagement', 'maxTravelDistance', Number(e.target.value))} className={inputClass} placeholder="VD: 20"/>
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

                                                {/* --- Max Bride Dress Value Configuration --- */}
                                                {formData.eventDays.wedding.brideDress > 0 && (
                                                    <div className="mt-4 pt-4 border-t border-app border-dashed">
                                                        <label className={labelClass}>Giá trị váy cưới tối đa trong gói (VND)</label>
                                                        <CurrencyInput 
                                                            value={String(formData.eventDays.wedding.maxBrideDressValue || '')} 
                                                            onChange={val => handleEventDayChange('wedding', 'maxBrideDressValue', Number(val))} 
                                                            className={inputClass}
                                                            placeholder="VD: 5000000"
                                                        />
                                                        <p className="text-xs text-app-secondary mt-1">
                                                            Nếu khách chọn váy giá trị cao hơn, phần chênh lệch sẽ tính phí. Lễ tân hưởng 8% hoa hồng trên phần chênh lệch.
                                                        </p>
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
                                                                <input id="weddingMaxTravel" type="number" value={formData.eventDays.wedding.maxTravelDistance || ''} onChange={e => handleEventDayChange('wedding', 'maxTravelDistance', Number(e.target.value))} className={inputClass} placeholder="VD: 50"/>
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
                                        <p className="font-semibold mb-2">Lương nhân viên:</p>
                                        <div className="space-y-3">
                                            {Object.entries(calculatedCosts.salaryDetails).map(([teamKey, teamData]) => {
                                                // FIX: Cast `teamData` to `any` to resolve "Property 'total' does not exist on type 'unknown'" error. The type of `teamData` is inferred as `unknown` because `Object.entries` returns `[string, unknown][]`.
                                                if ((teamData as any).total === 0) return null;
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
                                                                    {/* FIX: Cast `teamData` to `any` to access the `total` property. */}
                                                                    ({(((teamData as any).total / calculatedCosts.totalSalary * 100) || 0).toFixed(1)}% tổng lương)
                                                                </span>
                                                            </span>
                                                            {/* FIX: Cast `teamData` to `any` to access the `total` property. */}
                                                            <span className="text-app-primary">{(teamData as any).total.toLocaleString('vi-VN')} đ</span>
                                                        </div>
                                                        {/* FIX: Cast `teamData` to `any` to access the `components` property. */}
                                                        {(teamData as any).components.length > 0 && (
                                                            <div className="pl-4 mt-1 space-y-1 text-xs border-l border-app ml-2">
                                                                {/* FIX: Cast `teamData` to `any` to access the `components` property. */}
                                                                {(teamData as any).components.map((comp: any, index: number) => (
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

                                    {/* Totals */}
                                     <div className="flex justify-between font-bold pt-2 mt-2 border-t border-app">
                                        <span>
                                            Tổng lương dự kiến:
                                            <span className="text-xs ml-2 text-gray-400 font-normal">
                                                ({(calculatedCosts.totalSalary / calculatedCosts.totalCost * 100 || 0).toFixed(1)}% chi phí, {(calculatedCosts.totalSalary / formData.salePrice * 100 || 0).toFixed(1)}% giá gói)
                                            </span>
                                        </span>
                                        <span className="text-app-primary">{calculatedCosts.totalSalary.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                    <div className="flex justify-between font-bold pt-2 mt-2 border-t border-app text-base">
                                         <span>
                                            TỔNG CHI PHÍ:
                                            <span className="text-xs ml-2 text-gray-400 font-normal">
                                                ({(calculatedCosts.totalCost / formData.salePrice * 100 || 0).toFixed(1)}% giá gói)
                                            </span>
                                        </span>
                                        <span className="text-red-500">{calculatedCosts.totalCost.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                    <div className="flex justify-between font-bold text-lg pt-2 mt-2 border-t-2 border-app">
                                        <span>
                                            LỢI NHUẬN GỘP:
                                            <span className="text-sm ml-2 text-gray-400 font-normal">
                                                ({(calculatedCosts.grossProfit / formData.salePrice * 100 || 0).toFixed(1)}%)
                                            </span>
                                        </span>
                                        <span className="text-green-600 dark:text-green-500">{calculatedCosts.grossProfit.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                </div>
                            )}
                        </fieldset>

                    </div>
                     <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                        <button type="submit" className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ComboPackageModal;