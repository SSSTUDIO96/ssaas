
import React, { useState, useEffect } from 'react';
import { Supplier, ItemCategory, OnlineChannel, PurchaseChannel, SuppliedItem, SizeChartConfig } from '../../../types';
import { ITEM_CATEGORIES, COSTUME_GROUPS, ACCESSORY_ITEMS, ONLINE_CHANNELS, COUNTRIES } from '../../../constants';
import { getPhoneValidationError } from '../../../utils/validationUtils';

interface SupplierModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (supplier: Supplier) => void;
    supplier: Supplier | null;
}

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);

const SupplierModal: React.FC<SupplierModalProps> = ({ isOpen, onClose, onSave, supplier }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [suppliedItems, setSuppliedItems] = useState<SuppliedItem[]>([]);
    const [purchaseChannels, setPurchaseChannels] = useState<PurchaseChannel[]>([]);
    const [customCategoryName, setCustomCategoryName] = useState('');

    // NEW FIELDS
    const [type, setType] = useState<'standard' | 'ecommerce'>('standard');
    const [region, setRegion] = useState<'domestic' | 'foreign'>('domestic');
    const [country, setCountry] = useState('');
    const [customCountry, setCustomCountry] = useState(''); // NEW STATE for custom input

    // --- DYNAMIC SUB-CATEGORIES STATE ---
    const [dynamicCostumeGroups, setDynamicCostumeGroups] = useState<Record<string, string[]>>(COSTUME_GROUPS);
    const [dynamicAccessoryItems, setDynamicAccessoryItems] = useState<string[]>(ACCESSORY_ITEMS);

    useEffect(() => {
        // Load custom items from localStorage and merge
        const loadCustomData = () => {
            try {
                const storedCostumes = localStorage.getItem('custom_costume_map');
                if (storedCostumes) {
                    const parsed = JSON.parse(storedCostumes);
                    setDynamicCostumeGroups(prev => {
                        const next = { ...prev };
                        Object.keys(parsed).forEach(group => {
                            if (next[group]) {
                                // Merge unique
                                next[group] = Array.from(new Set([...next[group], ...parsed[group]]));
                            } else {
                                next[group] = parsed[group]; // New group if enabled in future
                            }
                        });
                        return next;
                    });
                }

                const storedAccessories = localStorage.getItem('custom_accessory_items');
                if (storedAccessories) {
                    const parsed = JSON.parse(storedAccessories);
                    setDynamicAccessoryItems(prev => Array.from(new Set([...prev, ...parsed])));
                }
            } catch (e) {
                console.error("Error loading custom categories", e);
            }
        };
        loadCustomData();
    }, []);

    const handleAddSubCategory = (mainCat: 'Trang phục' | 'Phụ kiện', groupOrItem: string, newItemName: string) => {
        if (!newItemName.trim()) return;
        const name = newItemName.trim();

        if (mainCat === 'Trang phục') {
            // groupOrItem is the Group Name (e.g. 'Vest', 'Váy')
            setDynamicCostumeGroups(prev => {
                const updatedGroup = [...(prev[groupOrItem] || []), name];
                const newState = { ...prev, [groupOrItem]: updatedGroup };

                // Save diff to localStorage
                // We only save the *custom* ones effectively, but simpler to save the "extra" map
                // Actually, let's just save the accumulation of custom items per group
                const currentCustomMap = JSON.parse(localStorage.getItem('custom_costume_map') || '{}');
                currentCustomMap[groupOrItem] = [...(currentCustomMap[groupOrItem] || []), name];
                localStorage.setItem('custom_costume_map', JSON.stringify(currentCustomMap));

                return newState;
            });
            // Auto-select
            handleSubCategoryToggle('Trang phục', name);
        } else {
            // Accessories
            setDynamicAccessoryItems(prev => {
                const newState = [...prev, name];

                const currentCustomList = JSON.parse(localStorage.getItem('custom_accessory_items') || '[]');
                currentCustomList.push(name);
                localStorage.setItem('custom_accessory_items', JSON.stringify(currentCustomList));

                return newState;
            });
            // Auto-select
            handleSubCategoryToggle('Phụ kiện', name);
        }
    };


    useEffect(() => {
        if (supplier) {
            setName(supplier.name);
            setPhone(supplier.phone);
            setSuppliedItems(JSON.parse(JSON.stringify(supplier.suppliedItems)));
            setPurchaseChannels(JSON.parse(JSON.stringify(supplier.purchaseChannels)));
            // Check if type/region exists (for backward compatibility), otherwise default
            setType(supplier.type || 'standard');
            setRegion(supplier.origin || 'domestic');

            // Handle Country Logic
            const savedCountry = supplier.country || '';
            const isInList = COUNTRIES.some(c => c.name === savedCountry);

            if (savedCountry && !isInList) {
                setCountry('Khác');
                setCustomCountry(savedCountry);
            } else {
                setCountry(savedCountry || 'Trung Quốc');
                setCustomCountry('');
            }

            // Load Size Charts
            setSizeCharts(supplier.sizeCharts || {});
        } else {
            setName('');
            setPhone('');
            setSuppliedItems([]);
            setPurchaseChannels([]);
            setCustomCategoryName('');
            setType('standard');
            setRegion('domestic');
            setCountry('Trung Quốc');
            setCustomCountry('');
            setSizeCharts({});
        }
    }, [supplier, isOpen]);

    const handleMainCategoryToggle = (category: ItemCategory | 'Khác') => {
        const existingCategory = suppliedItems.find(item => item.category === category);
        if (existingCategory) {
            setSuppliedItems(prev => prev.filter(item => item.category !== category));
        } else {
            setSuppliedItems(prev => [...prev, { category, subCategories: [] }]);
        }
    };

    const handleSubCategoryToggle = (mainCategory: ItemCategory | 'Khác', subCategory: string) => {
        setSuppliedItems(prev => prev.map(item => {
            if (item.category === mainCategory) {
                const subExists = item.subCategories.includes(subCategory);
                const newSubs = subExists
                    ? item.subCategories.filter(sub => sub !== subCategory)
                    : [...item.subCategories, subCategory];
                return { ...item, subCategories: newSubs };
            }
            return item;
        }));
    };

    const handleSelectAllSubCategories = (mainCategory: ItemCategory, subCategoryItems: readonly string[]) => {
        setSuppliedItems(prev => {
            return prev.map(item => {
                if (item.category === mainCategory) {
                    const currentSubCategories = new Set(item.subCategories);
                    const allSelected = subCategoryItems.every(sub => currentSubCategories.has(sub));

                    if (allSelected) {
                        // Deselect all from this group
                        subCategoryItems.forEach(sub => currentSubCategories.delete(sub));
                    } else {
                        // Select all from this group
                        subCategoryItems.forEach(sub => currentSubCategories.add(sub));
                    }
                    return { ...item, subCategories: Array.from(currentSubCategories) };
                }
                return item;
            });
        });
    };

    const addPurchaseChannel = () => {
        setPurchaseChannels(prev => [...prev, { type: 'Trực tiếp', link: '' }]);
    };

    const removePurchaseChannel = (index: number) => {
        setPurchaseChannels(prev => prev.filter((_, i) => i !== index));
    };

    const updatePurchaseChannel = (index: number, newChannel: PurchaseChannel) => {
        setPurchaseChannels(prev => prev.map((ch, i) => i === index ? newChannel : ch));
    };

    // --- SIZE CHART STATE ---
    const [sizeCharts, setSizeCharts] = useState<Record<string, { male: Record<string, { height: string, weight: string }>, female: Record<string, { height: string, weight: string }> }>>({});
    const [activeTab, setActiveTab] = useState<'info' | 'sizeChart'>('info');

    useEffect(() => {
        if (supplier) {
            setSizeCharts(supplier.sizeCharts || {});
        } else {
            setSizeCharts({});
        }
    }, [supplier, isOpen]);

    // Helper to update size chart
    const handleUpdateSizeChart = (group: string, gender: 'male' | 'female', size: string, field: 'height' | 'weight', value: string) => {
        setSizeCharts(prev => {
            const currentGroup = prev[group] || { male: {}, female: {} };
            const currentGender = currentGroup[gender] || {};
            const currentSize = currentGender[size] || { height: '', weight: '' };

            return {
                ...prev,
                [group]: {
                    ...currentGroup,
                    [gender]: {
                        ...currentGender,
                        [size]: { ...currentSize, [field]: value }
                    }
                }
            };
        });
    };

    const handleRemoveSizeChart = (group: string) => {
        if (window.confirm(`Xóa cấu hình bảng size cho nhóm ${group}?`)) {
            setSizeCharts(prev => {
                const next = { ...prev };
                delete next[group];
                return next;
            });
        }
    };

    const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', 'FreeSize'];

    const DEFAULT_MALE_AO_DAI_CONFIG: Record<string, { height: string, weight: string }> = {
        'S': { height: '158-163', weight: '48-54' },
        'M': { height: '160-168', weight: '55-60' },
        'L': { height: '165-173', weight: '60-66' },
        'XL': { height: '170-178', weight: '67-72' },
        '2XL': { height: '175-183', weight: '73-79' },
        '3XL': { height: '180-188', weight: '80-86' },
        '4XL': { height: '', weight: '87-92' },
        '5XL': { height: '', weight: '92-105' }
    };

    const DEFAULT_FEMALE_AO_DAI_CONFIG: Record<string, { height: string, weight: string }> = {
        'S': { height: '148-155', weight: '43-48' },
        'M': { height: '155-163', weight: '46-53' },
        'L': { height: '160-168', weight: '51-60' },
        'XL': { height: '165-173', weight: '57-65' }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Validate phone only if standard supplier
        if (type === 'standard' && phone) {
            const phoneError = getPhoneValidationError(phone);
            if (phoneError) {
                alert(phoneError);
                return;
            }
        }

        // Determine final country value
        let finalCountry = undefined;
        if (region === 'foreign') {
            if (country === 'Khác') {
                if (!customCountry.trim()) {
                    alert("Vui lòng nhập tên quốc gia.");
                    return;
                }
                finalCountry = customCountry.trim();
            } else {
                finalCountry = country;
            }
        }

        const finalSuppliedItems = suppliedItems.map(item => {
            if (item.category === 'Khác') {
                return { ...item, customCategoryName };
            }
            return item;
        }).filter(item => item.category !== 'Khác' || (item.category === 'Khác' && customCategoryName));

        const newSupplier: Supplier = {
            id: supplier?.id || '',
            name,
            phone,
            suppliedItems: finalSuppliedItems,
            purchaseChannels,
            stats: supplier?.stats || { pendingCount: 0, purchasedCount: 0, canceledCount: 0, totalSpent: 0 },
            type: type,
            origin: region,
            country: finalCountry,
            sizeCharts: sizeCharts, // Save Config
        };
        onSave(newSupplier);
    };

    const getRange = (val: string) => {
        const matches = (val || '').match(/\d+/g);
        return {
            min: matches && matches[0] ? matches[0] : '',
            max: matches && matches[1] ? matches[1] : ''
        };
    };

    // Helper to update size chart range
    const handleUpdateSizeChartRange = (group: string, gender: 'male' | 'female', size: string, field: 'height' | 'weight', type: 'min' | 'max', value: string) => {
        setSizeCharts(prev => {
            const currentGroup = prev[group] || { male: {}, female: {} };
            const currentGender = currentGroup[gender] || {};
            const item = currentGender[size] || { height: '', weight: '' };
            const currentVal = item[field] || '';

            const matches = currentVal.match(/\d+/g);
            let min = matches && matches[0] ? matches[0] : '';
            let max = matches && matches[1] ? matches[1] : '';

            if (type === 'min') min = value;
            else max = value;

            let newVal = '';
            // Store as plain number range "min-max"
            if (min && max) newVal = `${min}-${max}`;
            else if (min) newVal = min;
            else if (max) newVal = max;

            return {
                ...prev,
                [group]: {
                    ...currentGroup,
                    [gender]: {
                        ...currentGender,
                        [size]: { ...item, [field]: newVal }
                    }
                }
            };
        });
    };

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const fieldsetClassName = "border border-app p-4 rounded-md space-y-4";
    const legendClassName = "text-base font-semibold text-app-primary px-1";

    // Determine if we show tabs
    const isCostumeSupplier = suppliedItems.some(i => i.category === 'Trang phục');

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-5xl m-4 flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center">
                    <h3 className="text-xl font-bold text-app-primary">{supplier ? 'Chỉnh Sửa' : 'Thêm'} Nhà Cung Cấp</h3>

                    {/* TABS */}
                    {isCostumeSupplier && (
                        <div className="flex space-x-1 bg-app-bg p-1 rounded-lg border border-app">
                            <button
                                type="button"
                                onClick={() => setActiveTab('info')}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'info' ? 'bg-white dark:bg-gray-700 shadow text-app-primary' : 'text-app-secondary hover:text-app-primary'}`}
                            >
                                Thông tin chung
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('sizeChart')}
                                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'sizeChart' ? 'bg-white dark:bg-gray-700 shadow text-[var(--color-accent-600)]' : 'text-app-secondary hover:text-app-primary'}`}
                            >
                                Bảng Size (Trang phục)
                            </button>
                        </div>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                    <div className="p-6 space-y-6 overflow-y-auto flex-1">
                        {/* INFO TAB */}
                        {activeTab === 'info' && (
                            <>
                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Thông tin chung</legend>

                                    {/* NEW: Supplier Type Selection */}
                                    <div className="mb-4 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md border border-blue-200 dark:border-blue-800">
                                        <label className="block text-xs font-bold text-blue-800 dark:text-blue-300 uppercase mb-2">Loại hình NCC</label>
                                        <div className="flex gap-6">
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="supplierType"
                                                    value="standard"
                                                    checked={type === 'standard'}
                                                    onChange={() => setType('standard')}
                                                    className="text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="text-sm font-medium text-app-primary">Cá nhân / Cửa hàng</span>
                                            </label>
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="supplierType"
                                                    value="ecommerce"
                                                    checked={type === 'ecommerce'}
                                                    onChange={() => setType('ecommerce')}
                                                    className="text-blue-600 focus:ring-blue-500"
                                                />
                                                <span className="text-sm font-medium text-app-primary">Sàn Thương mại điện tử (Shopee, Taobao...)</span>
                                            </label>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="name" className={labelClass}>Tên Nhà Cung Cấp / Tên Sàn *</label>
                                            <input id="name" type="text" value={name} onChange={e => setName(e.target.value)} className={inputClass} required placeholder={type === 'ecommerce' ? "VD: Shopee, Taobao, 1688..." : "VD: Váy cưới Xinh..."} />
                                        </div>

                                        {type === 'standard' && (
                                            <div>
                                                <label htmlFor="phone" className={labelClass}>Số điện thoại</label>
                                                <input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} placeholder="10-12 số" />
                                            </div>
                                        )}

                                        {/* MOVED REGION SELECTOR HERE FOR BOTH TYPES */}
                                        <div>
                                            <label className={labelClass}>Khu vực</label>
                                            <div className="flex items-center gap-4 mt-2 h-[38px]">
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="region"
                                                        value="domestic"
                                                        checked={region === 'domestic'}
                                                        onChange={() => setRegion('domestic')}
                                                        className="text-green-600 focus:ring-green-500"
                                                    />
                                                    <span className="text-sm text-app-primary">Trong nước (VN)</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="region"
                                                        value="foreign"
                                                        checked={region === 'foreign'}
                                                        onChange={() => setRegion('foreign')}
                                                        className="text-purple-600 focus:ring-purple-500"
                                                    />
                                                    <span className="text-sm text-app-primary">Nước ngoài (QT)</span>
                                                </label>
                                            </div>
                                        </div>

                                        {/* NEW: COUNTRY SELECTOR (Conditional) */}
                                        {region === 'foreign' && (
                                            <div className="animate-fade-in space-y-2">
                                                <div>
                                                    <label className={labelClass}>Chọn Quốc gia</label>
                                                    <select
                                                        value={country}
                                                        onChange={e => setCountry(e.target.value)}
                                                        className={inputClass}
                                                    >
                                                        {COUNTRIES.map(c => (
                                                            <option key={c.code} value={c.name}>{c.name}</option>
                                                        ))}
                                                        <option value="Khác">Khác (Nhập tay)</option>
                                                    </select>
                                                </div>
                                                {country === 'Khác' && (
                                                    <div className="animate-fade-in">
                                                        <label className={labelClass}>Nhập tên quốc gia</label>
                                                        <input
                                                            type="text"
                                                            value={customCountry}
                                                            onChange={e => setCustomCountry(e.target.value)}
                                                            className={inputClass}
                                                            placeholder="VD: Anh, Pháp..."
                                                            required
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </fieldset>
                                <fieldset className={fieldsetClassName}>
                                    <legend className={legendClassName}>Mặt hàng cung cấp</legend>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
                                        {ITEM_CATEGORIES.map(cat => {
                                            const isChecked = suppliedItems.some(i => i.category === cat);
                                            return (
                                                <div key={cat} className="flex items-start">
                                                    <input id={`cat-${cat}`} type="checkbox" checked={isChecked} onChange={() => handleMainCategoryToggle(cat)} className="h-4 w-4 mt-1 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                    <label htmlFor={`cat-${cat}`} className="ml-2 text-sm font-medium text-app-primary">{cat}</label>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {suppliedItems.some(i => i.category === 'Khác') && (
                                        <div className="mt-2 pl-6"><input type="text" placeholder="Nhập tên nhóm chính..." value={customCategoryName} onChange={e => setCustomCategoryName(e.target.value)} className={inputClass} /></div>
                                    )}

                                    {suppliedItems.find(i => i.category === 'Trang phục') && (
                                        <div className="mt-4 pt-4 border-t border-app">
                                            <h4 className="font-semibold text-app-secondary mb-2">Chi tiết Trang phục</h4>
                                            {Object.entries(dynamicCostumeGroups).map(([group, items]: [string, string[]]) => {
                                                const trangPhucItem = suppliedItems.find(i => i.category === 'Trang phục');
                                                const allSelected = trangPhucItem ? items.every(item => trangPhucItem.subCategories.includes(item)) : false;

                                                return (
                                                    <div key={group} className="mb-2">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <p className="font-medium text-sm text-app-primary">{group}</p>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSelectAllSubCategories('Trang phục', items)}
                                                                className="text-xs text-[var(--color-accent-600)] hover:underline font-semibold"
                                                            >
                                                                {allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                                            </button>
                                                        </div>
                                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1 pl-4">
                                                            {items.map(item => {
                                                                if (item === 'Khác') return null;
                                                                return (
                                                                    <div key={item} className="flex items-center">
                                                                        <input id={`sub-${item}`} type="checkbox" checked={suppliedItems.find(i => i.category === 'Trang phục')?.subCategories.includes(item)} onChange={() => handleSubCategoryToggle('Trang phục', item)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                                        <label htmlFor={`sub-${item}`} className="ml-2 text-sm text-app-secondary">{item}</label>
                                                                    </div>
                                                                )
                                                            })}
                                                            <div className="flex items-center">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newName = prompt(`Thêm loại mới vào nhóm ${group}:`);
                                                                        if (newName) handleAddSubCategory('Trang phục', group, newName);
                                                                    }}
                                                                    className="flex items-center gap-1 text-sm font-medium text-[var(--color-accent-600)] hover:text-[var(--color-accent-700)] transition-colors px-2 py-0.5 rounded border border-dashed border-[var(--color-accent-400)] hover:bg-[var(--color-accent-50)]"
                                                                >
                                                                    + Thêm
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {suppliedItems.find(i => i.category === 'Phụ kiện') && (
                                        <div className="mt-4 pt-4 border-t border-app">
                                            <div className="flex justify-between items-center mb-2">
                                                <h4 className="font-semibold text-app-secondary">Chi tiết Phụ kiện</h4>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectAllSubCategories('Phụ kiện', dynamicAccessoryItems)}
                                                    className="text-xs text-[var(--color-accent-600)] hover:underline font-semibold"
                                                >
                                                    {(() => {
                                                        const phuKienItem = suppliedItems.find(i => i.category === 'Phụ kiện');
                                                        const allSelected = phuKienItem ? dynamicAccessoryItems.filter(i => i !== 'Khác').every(item => phuKienItem.subCategories.includes(item)) : false;
                                                        return allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả';
                                                    })()}
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1 pl-4">
                                                {dynamicAccessoryItems.map(item => {
                                                    if (item === 'Khác') return null;
                                                    return (
                                                        <div key={item} className="flex items-center">
                                                            <input id={`sub-${item}`} type="checkbox" checked={suppliedItems.find(i => i.category === 'Phụ kiện')?.subCategories.includes(item)} onChange={() => handleSubCategoryToggle('Phụ kiện', item)} className="h-4 w-4 rounded border-gray-300 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" />
                                                            <label htmlFor={`sub-${item}`} className="ml-2 text-sm text-app-secondary">{item}</label>
                                                        </div>
                                                    )
                                                })}
                                                <div className="flex items-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const newName = prompt(`Thêm loại phụ kiện mới:`);
                                                            if (newName) handleAddSubCategory('Phụ kiện', 'Phụ kiện', newName);
                                                        }}
                                                        className="flex items-center gap-1 text-sm font-medium text-[var(--color-accent-600)] hover:text-[var(--color-accent-700)] transition-colors px-2 py-0.5 rounded border border-dashed border-[var(--color-accent-400)] hover:bg-[var(--color-accent-50)]"
                                                    >
                                                        + Thêm
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </fieldset>

                                {/* Only show purchase channels for standard suppliers */}
                                {type === 'standard' && (
                                    <fieldset className={fieldsetClassName}>
                                        <legend className={legendClassName}>Kênh mua hàng</legend>
                                        <div className="space-y-3">
                                            {purchaseChannels.map((pc, index) => (
                                                <div key={index} className="flex items-center space-x-2 p-2 bg-app-bg rounded-md">
                                                    <select value={pc.type} onChange={e => updatePurchaseChannel(index, e.target.value === 'Online' ? { type: 'Online', channel: 'Facebook', link: '' } : { type: 'Trực tiếp', link: '' })} className={`${inputClass} w-32`}>
                                                        <option value="Trực tiếp">Trực tiếp</option>
                                                        <option value="Online">Online</option>
                                                    </select>
                                                    {pc.type === 'Online' && (
                                                        <>
                                                            <select value={pc.channel} onChange={e => updatePurchaseChannel(index, { ...pc, channel: e.target.value as OnlineChannel })} className={`${inputClass} w-32`}>
                                                                {ONLINE_CHANNELS.map(ch => <option key={ch} value={ch}>{ch}</option>)}
                                                            </select>
                                                            <input type="text" placeholder="Link cửa hàng / SĐT Zalo/..." value={pc.link} onChange={e => updatePurchaseChannel(index, { ...pc, link: e.target.value })} className={`${inputClass} flex-1 min-w-[200px]`} required />
                                                        </>
                                                    )}
                                                    <button type="button" onClick={() => removePurchaseChannel(index)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-md"><TrashIcon className="h-4 w-4" /></button>
                                                </div>
                                            ))}
                                        </div>
                                        <button type="button" onClick={addPurchaseChannel} className="mt-2 text-sm text-[var(--color-accent-600)] hover:underline">+ Thêm kênh</button>
                                    </fieldset>
                                )}
                            </>
                        )}

                        {/* SIZE CHART TAB */}
                        {activeTab === 'sizeChart' && (
                            <div className="space-y-6">
                                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-md border border-blue-200 dark:border-blue-800">
                                    <p className="text-sm text-blue-800 dark:text-blue-200">
                                        💡 Tại đây bạn có thể cấu hình bảng Size (Chiều cao / Cân nặng gợi ý) cho từng nhóm mặt hàng (Ví dụ: Váy cưới, Vest...).
                                        Khi nhập hàng, hệ thống sẽ tự động điền gợi ý dựa theo Size bạn chọn.
                                    </p>
                                </div>

                                {/* GROUP SELECTION */}
                                <div className="flex gap-4 items-end">
                                    <div className="flex-1 max-w-xs">
                                        <label className={labelClass}>Chọn nhóm để cấu hình</label>
                                        <select
                                            className={inputClass}
                                            onChange={(e) => {
                                                if (e.target.value) {
                                                    const group = e.target.value;
                                                    if (!sizeCharts[group]) {
                                                        // Init empty group
                                                        const initialConfig: SizeChartConfig = { male: {}, female: {} };

                                                        // Pre-fill Defaults for Áo dài Nam & Nữ
                                                        if (group === 'Áo dài') {
                                                            Object.entries(DEFAULT_MALE_AO_DAI_CONFIG).forEach(([size, config]) => {
                                                                initialConfig.male[size] = config;
                                                            });
                                                            Object.entries(DEFAULT_FEMALE_AO_DAI_CONFIG).forEach(([size, config]) => {
                                                                initialConfig.female[size] = config;
                                                            });
                                                        }

                                                        setSizeCharts(prev => ({ ...prev, [group]: initialConfig }));
                                                    }
                                                }
                                            }}
                                            value=""
                                        >
                                            <option value="">-- Thêm nhóm --</option>
                                            {Object.keys(dynamicCostumeGroups).map(g => (
                                                <option key={g} value={g} disabled={!!sizeCharts[g]}>{g}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* LIST OF CONFIGURED GROUPS */}
                                {Object.entries(sizeCharts).map(([group, config]: [string, SizeChartConfig]) => (
                                    <fieldset key={group} className={fieldsetClassName}>
                                        <div className="flex justify-between items-center border-b border-app pb-2 mb-4">
                                            <legend className={legendClassName + " border-b-0"}>{group}</legend>
                                            <div className="flex items-center gap-3">
                                                {/* Button Load Defaults */}
                                                {(group === 'Áo dài') && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (window.confirm('Bạn có chắc muốn nạp lại bảng size chuẩn? Các dữ liệu hiện tại của nhóm này sẽ bị ghi đè.')) {
                                                                const initialConfig: SizeChartConfig = { male: {}, female: {} };
                                                                Object.entries(DEFAULT_MALE_AO_DAI_CONFIG).forEach(([size, config]) => {
                                                                    initialConfig.male[size] = config;
                                                                });
                                                                Object.entries(DEFAULT_FEMALE_AO_DAI_CONFIG).forEach(([size, c]) => {
                                                                    initialConfig.female[size] = c;
                                                                });
                                                                setSizeCharts(prev => ({ ...prev, [group]: initialConfig }));
                                                            }
                                                        }}
                                                        className="text-blue-600 hover:text-blue-800 text-xs font-medium bg-blue-50 px-2 py-1 rounded"
                                                    >
                                                        Nạp chuẩn
                                                    </button>
                                                )}
                                                <button type="button" onClick={() => handleRemoveSizeChart(group)} className="text-red-500 hover:text-red-700 text-sm font-medium">Xóa cấu hình</button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            {/* MALE */}
                                            <div>
                                                <h5 className="font-bold text-app-secondary mb-2 text-center border-b border-app pb-1">NAM</h5>
                                                <div className="space-y-2">
                                                    {SIZES.map(size => {
                                                        const val = config.male?.[size] || { height: '', weight: '' };
                                                        const hRange = getRange(val.height);
                                                        const wRange = getRange(val.weight);
                                                        return (
                                                            <div key={`male-${size}`} className="flex items-center gap-2">
                                                                <span className="w-10 font-mono font-bold text-center text-sm">{size}</span>
                                                                <div className="flex items-center gap-1 flex-1">
                                                                    <input type="text" placeholder="Cao (min)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={hRange.min} onChange={e => handleUpdateSizeChartRange(group, 'male', size, 'height', 'min', e.target.value)} />
                                                                    <span className="text-gray-400">-</span>
                                                                    <input type="text" placeholder="(max)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={hRange.max} onChange={e => handleUpdateSizeChartRange(group, 'male', size, 'height', 'max', e.target.value)} />
                                                                </div>
                                                                <div className="flex items-center gap-1 flex-1">
                                                                    <input type="text" placeholder="Nặng (min)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={wRange.min} onChange={e => handleUpdateSizeChartRange(group, 'male', size, 'weight', 'min', e.target.value)} />
                                                                    <span className="text-gray-400">-</span>
                                                                    <input type="text" placeholder="(max)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={wRange.max} onChange={e => handleUpdateSizeChartRange(group, 'male', size, 'weight', 'max', e.target.value)} />
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* FEMALE */}
                                            <div>
                                                <h5 className="font-bold text-app-secondary mb-2 text-center border-b border-app pb-1">NỮ</h5>
                                                <div className="space-y-2">
                                                    {SIZES.map(size => {
                                                        const val = config.female?.[size] || { height: '', weight: '' };
                                                        const hRange = getRange(val.height);
                                                        const wRange = getRange(val.weight);
                                                        return (
                                                            <div key={`female-${size}`} className="flex items-center gap-2">
                                                                <span className="w-10 font-mono font-bold text-center text-sm">{size}</span>
                                                                <div className="flex items-center gap-1 flex-1">
                                                                    <input type="text" placeholder="Cao (min)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={hRange.min} onChange={e => handleUpdateSizeChartRange(group, 'female', size, 'height', 'min', e.target.value)} />
                                                                    <span className="text-gray-400">-</span>
                                                                    <input type="text" placeholder="(max)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={hRange.max} onChange={e => handleUpdateSizeChartRange(group, 'female', size, 'height', 'max', e.target.value)} />
                                                                </div>
                                                                <div className="flex items-center gap-1 flex-1">
                                                                    <input type="text" placeholder="Nặng (min)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={wRange.min} onChange={e => handleUpdateSizeChartRange(group, 'female', size, 'weight', 'min', e.target.value)} />
                                                                    <span className="text-gray-400">-</span>
                                                                    <input type="text" placeholder="(max)" className={`${inputClass} text-xs h-8 text-center !px-1`} value={wRange.max} onChange={e => handleUpdateSizeChartRange(group, 'female', size, 'weight', 'max', e.target.value)} />
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                    </fieldset>
                                ))}
                                {Object.keys(sizeCharts).length === 0 && (
                                    <div className="text-center text-gray-400 italic py-8">Chưa có nhóm nào được cấu hình bảng Size. Hãy chọn nhóm ở trên để bắt đầu.</div>
                                )}
                            </div>
                        )}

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


export default SupplierModal;
