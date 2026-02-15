import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ConceptShoot, ComboCategory, ConceptShootModel, ConceptShootExpense, ConceptShootConcept, InventoryItem, SelectedItemCostume, Staff, Expense, ExpensePayment, GalleryAlbum, SelectedItemWithDates } from '../../../types';
import { COMBO_CATEGORIES } from '../../../constants';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { usePersonnel, useContracts, useInventory } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useSettingsContext as useSettings } from '../../../contexts/SettingsContext';
import { useNotification } from '../../../contexts/NotificationContext';
import CurrencyInput from '../../../components/CurrencyInput';
import CostumeSelectionModal from '../../contracts/components/selectedItems/CostumeSelectionModal';
import { getVietnamDateString } from '../../../utils/dateUtils';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';
import { uploadImage } from '../../../services/uploadService';
import { EyeIcon, TrashIcon, BanknotesIcon, CameraIcon, CheckBadgeIcon, ExclamationTriangleIcon, ClockIcon, PlusIcon } from '../../contracts/components/shared/Icons';

interface AddConceptShootModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (shoot: Omit<ConceptShoot, 'id'>) => void;
    existingShoot?: ConceptShoot; // New prop for editing
}

// Enhanced TimeInput
const TimeInput: React.FC<{ value: string; onChange: (val: string) => void; disabled?: boolean }> = ({ value, onChange, disabled }) => {
    const [hour, minute] = (value || '09:00').split(':');
    const handleTimeChange = (type: 'hour' | 'minute', val: string) => {
        if (type === 'hour') onChange(`${val}:${minute} `);
        else onChange(`${hour}:${val} `);
    };
    return (
        <div className="flex items-center gap-1">
            <select value={hour} onChange={e => handleTimeChange('hour', e.target.value)} className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-sm min-w-[60px] disabled:bg-gray-200 dark:disabled:bg-gray-700" disabled={disabled}>
                {Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')).map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            <span className="font-bold text-app-secondary">:</span>
            <select value={minute} onChange={e => handleTimeChange('minute', e.target.value)} className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-sm min-w-[60px] disabled:bg-gray-200 dark:disabled:bg-gray-700" disabled={disabled}>
                {['00', '15', '30', '45'].map(m => <option key={m} value={m}>{m}</option>)}
            </select>
        </div>
    );
};

// --- NEW COMPONENT: Payment History & Input ---
const PaymentHistorySection: React.FC<{
    expenseId?: string; // If linked to an expense
    label?: string; // Added label prop
    cost: number;
    paid: number;
    proofImage?: string;
    onCostChange: (val: number) => void;
    onPaidChange: (val: number) => void;
    onProofChange: (url: string) => void;

    paymentMethod?: string;
    payerId?: number;
    onMethodChange: (val: 'Tiền mặt' | 'Chuyển khoản' | 'Ship/Code') => void;
    onPayerChange: (val: number) => void;
    staffList: Staff[];
    defaultPayerId?: number;

    canEdit: boolean;
    readOnly?: boolean;
    expenses: Expense[]; // Pass all expenses to find history
}> = ({ expenseId, label, cost, paid, proofImage, paymentMethod, payerId, onCostChange, onPaidChange, onProofChange, onMethodChange, onPayerChange, staffList, defaultPayerId, canEdit, readOnly, expenses }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const remaining = Math.max(0, cost - paid);

    // Find detailed payment history if expenseId exists
    const paymentHistory = useMemo(() => {
        if (!expenseId) return [];
        const exp = expenses.find(e => e.id === expenseId);
        return exp?.payments || [];
    }, [expenseId, expenses]);

    // Initialize default payer/method if not set but payment exists (Legacy Support)
    useEffect(() => {
        if (paid > 0 && !paymentMethod) onMethodChange('Chuyển khoản');
        if (paid > 0 && !payerId && defaultPayerId) onPayerChange(defaultPayerId);
    }, [paid, paymentMethod, payerId, defaultPayerId]);

    const [proofUploading, setProofUploading] = useState(false);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setProofUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'payments');
                onProofChange(url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setProofUploading(false);
            }
        }
    };

    const getStaffName = (id?: number) => staffList.find(s => s.id === id)?.name || 'Không rõ';

    const inputBorderClass = "block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-sm focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500";
    const labelClass = "block text-xs font-bold text-gray-500 uppercase mb-1";

    return (
        <div className="bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-lg p-3 h-full flex flex-col justify-between">
            {/* Top Row: Cost & Total Paid */}
            <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                    <label className={labelClass}>{label || "Chi phí (Dự kiến)"}</label>
                    {canEdit ? (
                        <CurrencyInput
                            value={String(cost)}
                            onChange={(val) => onCostChange(Number(val))}
                            className={`${inputBorderClass} font - bold text - gray - 900 dark: text - white`}
                            placeholder="0"
                        />
                    ) : (
                        <div className={`${inputBorderClass} font - bold`}>{cost.toLocaleString()}</div>
                    )}
                </div>
                <div>
                    <label className={labelClass}>Đã thanh toán (Tổng)</label>
                    <div className="py-2 px-2 font-bold text-green-600 text-sm">{paid.toLocaleString()}</div>
                </div>
            </div>

            {/* Payment History List (View Only in this context mostly) */}
            {paymentHistory.length > 0 && (
                <div className="mb-3 border-t border-dashed border-gray-300 pt-2">
                    <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Lịch sử thanh toán</p>
                    <div className="space-y-1.5 max-h-24 overflow-y-auto">
                        {paymentHistory.map((p: ExpensePayment) => (
                            <div key={p.id} className="flex justify-between items-center text-xs bg-white dark:bg-gray-700 p-1.5 rounded border border-gray-200 dark:border-gray-600">
                                <div>
                                    <span className="font-bold text-green-600">{p.amount.toLocaleString()}đ</span>
                                    <span className="text-gray-400 mx-1">|</span>
                                    <span className="text-gray-500">{new Date(p.date).toLocaleDateString('vi-VN')}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-[9px] bg-gray-100 dark:bg-gray-600 px-1 rounded">{p.method}</span>
                                    {p.proofImageUrl && (
                                        <a href={p.proofImageUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">
                                            <CameraIcon className="h-3 w-3" />
                                        </a>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* New Payment Entry (Only if creating new or manually editing logic kept for simplicity) */}
            {(!expenseId || paid === 0) && ( // Only show direct edit if no complex history yet
                <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-3">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-500">Còn nợ:</span>
                        <span className={`font - bold text - sm ${remaining > 0 ? 'text-red-500' : 'text-green-500'} `}>
                            {remaining.toLocaleString()} đ
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[10px] text-gray-400 uppercase mb-0.5">Người chi</label>
                            {canEdit ? (
                                <select
                                    value={payerId || ''}
                                    onChange={e => onPayerChange(Number(e.target.value))}
                                    className="block w-full rounded-md border-gray-300 dark:border-gray-600 text-xs py-1.5 px-2 bg-white dark:bg-gray-700"
                                >
                                    <option value="">-- Chọn --</option>
                                    {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            ) : (
                                <span className="text-xs font-semibold">{getStaffName(payerId)}</span>
                            )}
                        </div>
                        <div>
                            <label className="block text-[10px] text-gray-400 uppercase mb-0.5">Hình thức</label>
                            {canEdit ? (
                                <select
                                    value={paymentMethod || 'Chuyển khoản'}
                                    onChange={e => onMethodChange(e.target.value as any)}
                                    className="block w-full rounded-md border-gray-300 dark:border-gray-600 text-xs py-1.5 px-2 bg-white dark:bg-gray-700"
                                >
                                    <option value="Chuyển khoản">Chuyển khoản</option>
                                    <option value="Tiền mặt">Tiền mặt</option>
                                </select>
                            ) : (
                                <span className="text-xs font-semibold">{paymentMethod}</span>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className={`block text - [10px] uppercase font - bold mb - 1 ${paid > 0 ? 'text-red-600' : 'text-gray-400'} `}>
                            Minh chứng {paid > 0 ? '(Bắt buộc)' : ''}
                        </label>
                        {/* Input Amount for Initial Payment */}
                        <div className="mb-2">
                            <label className="block text-[10px] text-gray-400 uppercase mb-0.5">Số tiền trả ngay</label>
                            <CurrencyInput
                                value={String(paid)}
                                onChange={(val) => onPaidChange(Number(val))}
                                className={`${inputBorderClass} font - bold text - green - 600 text - xs`}
                                placeholder="0"
                                disabled={!canEdit}
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                capture="environment"
                                onChange={handleFileChange}
                            />
                            {canEdit ? (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`flex - 1 flex items - center justify - center gap - 2 py - 2 rounded border text - xs font - bold transition - all ${proofImage
                                        ? 'bg-green-50 border-green-200 text-green-700'
                                        : (paid > 0 ? 'bg-red-50 border-red-200 text-red-600 animate-pulse' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100')
                                        } `}
                                    title={proofImage ? "Thay đổi ảnh" : "Tải ảnh"}
                                >
                                    <CameraIcon className="h-4 w-4" />
                                    {proofImage ? 'Đã tải ảnh' : 'Tải ảnh xác thực'}
                                </button>
                            ) : proofImage ? (
                                <a href={proofImage} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-2 text-xs text-blue-600 bg-blue-50 border border-blue-200 rounded hover:underline font-bold flex items-center justify-center gap-1">
                                    <CheckBadgeIcon className="h-4 w-4" /> Xem ảnh
                                </a>
                            ) : (
                                <span className="flex-1 text-center py-2 text-xs text-red-400 italic bg-red-50 border border-red-100 rounded">Thiếu ảnh</span>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {expenseId && (
                <div className="mt-2 pt-2 border-t border-gray-200 text-center">
                    <span className="text-[10px] text-gray-400 italic">Để thêm thanh toán mới, vui lòng vào mục <strong>Tài chính -{'>'} Quản lý Dòng tiền</strong></span>
                </div>
            )}
        </div>
    );
};

const AddConceptShootModal: React.FC<AddConceptShootModalProps> = ({ isOpen, onClose, onSave, existingShoot }) => {
    const { staffList } = usePersonnel();
    const { galleryAlbums, expenses, addGalleryAlbum } = useContracts();
    const { inventoryItems } = useInventory();
    const { user, checkPermission } = useAuth();
    const { serviceCategories, studioInfo } = useSettings(); // Use dynamic settings
    const { notify } = useNotification();

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const isReception = checkPermission(['Lễ Tân']);
    const isReadOnlyCore = !!existingShoot && !isDirector;
    const canViewFinance = isDirector || isReception;

    const [type, setType] = useState<'concept' | 'makeup'>('concept');
    const [conceptGroup, setConceptGroup] = useState<ComboCategory | ''>('');
    const [date, setDate] = useState(getVietnamDateString());
    const [photoStaffId, setPhotoStaffId] = useState('');
    const [makeupStaffId, setMakeupStaffId] = useState('');

    const [models, setModels] = useState<ConceptShootModel[]>([]);
    const [concepts, setConcepts] = useState<ConceptShootConcept[]>([]); // Initialize empty then fill
    const [expensesList, setExpensesList] = useState<ConceptShootExpense[]>([]);

    // Validation State
    const [duplicateConcepts, setDuplicateConcepts] = useState<string[]>([]);

    // Costume Modal State
    const [activeConceptIndex, setActiveConceptIndex] = useState<number | null>(null);
    const [activeModelId, setActiveModelId] = useState<string | null>(null);
    const [isCostumeModalOpen, setIsCostumeModalOpen] = useState(false);

    // Preview Modal State
    const [lightboxItem, setLightboxItem] = useState<InventoryItem | null>(null);

    // Code Generator Logic
    const generateConceptCode = (indexOffset: number = 0) => {
        if (!studioInfo?.name) return '';

        const name = studioInfo.name.trim().toUpperCase();
        let prefix = '';

        if (name.length <= 4) {
            prefix = name;
        } else {
            const words = name.split(/\s+/);
            if (words.length === 1) {
                prefix = words[0][0];
            } else {
                prefix = words.map(w => w[0]).join('');
            }
        }

        // Count existing albums in this group
        const existingCount = galleryAlbums.filter(a => a.category === conceptGroup).length;
        const currentCount = existingCount + 1 + indexOffset;

        return `${prefix}${String(currentCount).padStart(2, '0')} `;
    };

    // Load Data
    useEffect(() => {
        if (isOpen) {
            if (existingShoot) {
                setType(existingShoot.type);
                setConceptGroup(existingShoot.conceptGroup);
                setDate(existingShoot.shootDate);
                setPhotoStaffId(existingShoot.personnel.Photo ? String(existingShoot.personnel.Photo) : '');
                setMakeupStaffId(existingShoot.personnel.Makeup ? String(existingShoot.personnel.Makeup) : '');
                setModels(JSON.parse(JSON.stringify(existingShoot.models)));
                setConcepts(JSON.parse(JSON.stringify(existingShoot.concepts)));
                setExpensesList(JSON.parse(JSON.stringify(existingShoot.extraExpenses || [])));
            } else {
                setDate(getVietnamDateString());
                setPhotoStaffId('');
                setMakeupStaffId('');
                setType('concept');
                setConceptGroup('');
                setModels([]);
                // Initial concept will be added via effect when group is selected or manually
                setConcepts([]);
                setExpensesList([]);
            }
            setDuplicateConcepts([]);
        }
    }, [isOpen, existingShoot, user]);

    // Initial Concept when creating new
    useEffect(() => {
        if (isOpen && !existingShoot && concepts.length === 0 && conceptGroup) {
            setConcepts([{
                id: `c - ${Date.now()} `,
                conceptName: '',
                conceptCode: generateConceptCode(0),
                startTime: '09:00',
                endTime: '12:00',
                costumesByModel: {},
                costumes: []
            }]);
        }
        // If group changes, update codes for EMPTY/NEW concepts? 
        // Or just let user add new ones. 
        // Better: When starting, we want one empty concept with correct code.
    }, [conceptGroup, isOpen, existingShoot]);

    // Auto-update codes if group changes (optional, but helpful for new shoots)
    useEffect(() => {
        if (!existingShoot && conceptGroup && concepts.length > 0) {
            // Re-generate codes for concepts that look like new auto-generated ones (optional heuristic)
            // For now, let's just update ALL of them since it's a new shoot setup
            setConcepts(prev => prev.map((c, i) => ({
                ...c,
                conceptCode: generateConceptCode(i)
            })));
        }
    }, [conceptGroup]); // Depend ONLY on conceptGroup to avoid infinite loops

    // ... (rest of effects)

    const addConcept = () => {
        const nextCode = generateConceptCode(concepts.length);
        setConcepts([...concepts, {
            id: `c - ${Date.now()} -${Math.random()} `,
            conceptName: '',
            conceptCode: nextCode,
            startTime: '09:00',
            endTime: '12:00',
            costumesByModel: {},
            costumes: []
        }]);
    };
    // ...

    // Update default models when group changes
    useEffect(() => {
        if (!existingShoot && isOpen && !models.length) {
            const defaultPayer = user ? user.id : undefined;

            if (conceptGroup === 'Cưới Studio') {
                setModels([
                    { id: `m - ${Date.now()} -groom`, name: '', role: 'groom', hiringCost: 0, paidAmount: 0, payerId: defaultPayer, paymentMethod: 'Chuyển khoản' },
                    { id: `m - ${Date.now()} -bride`, name: '', role: 'bride', hiringCost: 0, paidAmount: 0, payerId: defaultPayer, paymentMethod: 'Chuyển khoản' }
                ]);
            } else if (conceptGroup) {
                setModels([
                    { id: `m - ${Date.now()} `, name: '', role: 'female_model', hiringCost: 0, paidAmount: 0, payerId: defaultPayer, paymentMethod: 'Chuyển khoản' }
                ]);
            }
        }
    }, [conceptGroup, existingShoot, isOpen, user]);

    // --- Model Handlers ---
    const addModel = () => setModels([...models, {
        id: `m - ${Date.now()} -${Math.random()} `,
        name: '', role: 'female_model', hiringCost: 0, paidAmount: 0,
        payerId: user?.id, paymentMethod: 'Chuyển khoản'
    }]);

    const removeModel = (index: number) => setModels(models.filter((_, i) => i !== index));
    const updateModel = (index: number, field: keyof ConceptShootModel, value: any) => {
        const newModels = [...models];
        (newModels[index] as any)[field] = value;
        setModels(newModels);
    };

    // --- Concept Handlers ---
    const existingConceptNamesInGroup = useMemo(() => {
        if (!conceptGroup) return [];
        return galleryAlbums.filter(a => a.category === conceptGroup).map(a => a.name.trim());
    }, [conceptGroup, galleryAlbums]);

    // Check duplicates on change
    useEffect(() => {
        const dups: string[] = [];
        concepts.forEach(c => {
            const name = c.conceptName.trim();
            if (name && existingConceptNamesInGroup.some(n => n.toLowerCase() === name.toLowerCase())) {
                dups.push(c.id);
            }
        });
        setDuplicateConcepts(dups);
    }, [concepts, existingConceptNamesInGroup]);

    const removeConcept = (index: number) => setConcepts(concepts.filter((_, i) => i !== index));
    const updateConcept = (index: number, field: keyof ConceptShootConcept, value: any) => {
        const newConcepts = [...concepts];
        (newConcepts[index] as any)[field] = value;
        setConcepts(newConcepts);
    };

    const openCostumeSelection = (index: number, modelId: string) => {
        setActiveConceptIndex(index);
        setActiveModelId(modelId);
        setIsCostumeModalOpen(true);
    };

    const handleCostumeSave = (selectedItems: SelectedItemWithDates[]) => {
        if (activeConceptIndex !== null && activeModelId) {
            const newConcepts = [...concepts];
            if (!newConcepts[activeConceptIndex].costumesByModel) newConcepts[activeConceptIndex].costumesByModel = {};
            newConcepts[activeConceptIndex].costumesByModel[activeModelId] = selectedItems;
            setConcepts(newConcepts);
        }
        setIsCostumeModalOpen(false);
        setActiveConceptIndex(null);
        setActiveModelId(null);
    };

    // --- Expense Handlers ---
    const addExpense = () => setExpensesList([...expensesList, {
        description: '', amount: 0, paidAmount: 0,
        payerId: user?.id, paymentMethod: 'Chuyển khoản'
    }]);

    const removeExpense = (index: number) => setExpensesList(expensesList.filter((_, i) => i !== index));
    const updateExpense = (index: number, field: keyof ConceptShootExpense, value: any) => {
        const newExpenses = [...expensesList];
        (newExpenses[index] as any)[field] = value;
        setExpensesList(newExpenses);
    };

    const showCostumeDetail = (itemId: string) => {
        const item = inventoryItems.find(i => i.id === itemId);
        if (item) setLightboxItem(item);
    };

    // --- Totals ---
    const totalEstimate = useMemo(() => {
        const modelCost = models.reduce((sum, m) => sum + Number(m.hiringCost), 0);
        const extraCost = expensesList.reduce((sum, e) => sum + Number(e.amount), 0);
        return modelCost + extraCost;
    }, [models, expensesList]);

    const totalPaid = useMemo(() => {
        const modelPaid = models.reduce((sum, m) => sum + Number(m.paidAmount || 0), 0);
        const extraPaid = expensesList.reduce((sum, e) => sum + Number(e.paidAmount || 0), 0);
        return modelPaid + extraPaid;
    }, [models, expensesList]);

    const totalRemaining = totalEstimate - totalPaid;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // --- VALIDATION LOGIC ---
        const missingFields: string[] = [];

        if (!conceptGroup) missingFields.push("Nhóm Concept (Bắt buộc)");
        if (!date) missingFields.push("Ngày chụp (Bắt buộc)");

        models.forEach((m, idx) => {
            if (!m.name.trim()) missingFields.push(`Tên mẫu ảnh(STT ${idx + 1})`);
        });

        concepts.forEach((c, idx) => {
            if (!c.conceptName.trim()) missingFields.push(`Tên Concept(STT ${idx + 1})`);
        });

        // Check for paid items without proof
        const missingModelProof = models.some(m => (m.paidAmount || 0) > 0 && !m.paymentProofUrl);
        const missingExpenseProof = expensesList.some(e => (e.paidAmount || 0) > 0 && !e.paymentProofUrl);

        if (missingModelProof) missingFields.push("Ảnh minh chứng thanh toán chi phí Mẫu");
        if (missingExpenseProof) missingFields.push("Ảnh minh chứng thanh toán Chi phí phát sinh");

        if (missingFields.length > 0) {
            alert(`Vui lòng bổ sung các thông tin còn thiếu: \n - ${missingFields.join('\n- ')} `);
            return;
        }

        // --- AUTO-CREATE GALLERY ALBUMS LOGIC ---
        let createdAlbumsCount = 0;
        if (conceptGroup) {
            concepts.forEach(c => {
                // In this modal, we only input conceptName text (via input or datalist).
                const finalName = c.conceptName;

                if (finalName && finalName.trim() !== '') {
                    const normalizedName = finalName.trim().toLowerCase();
                    const fullAlbumName = c.conceptCode ? `${c.conceptCode} - ${finalName} ` : finalName;

                    // Check duplicate strictly by generated name or concept code
                    const albumExists = galleryAlbums.some(a =>
                        (a.category === conceptGroup && a.name.trim().toLowerCase() === fullAlbumName.toLowerCase()) ||
                        (c.conceptCode && a.conceptCode === c.conceptCode)
                    );

                    if (!albumExists) {
                        addGalleryAlbum({
                            name: fullAlbumName,
                            category: conceptGroup as ComboCategory,
                            description: `Mã: ${c.conceptCode || 'N/A'}. Album tự động khởi tạo từ lịch chụp ngày ${date}.`,
                            images: [],
                            status: 'published',
                            style: 'Khác',
                            customStyle: type === 'makeup' ? 'Layout Makeup' : 'Mẫu tự tạo',
                            conceptCode: c.conceptCode,
                            source: 'shoot'
                        });
                        createdAlbumsCount++;
                    }
                }
            });
        }

        if (createdAlbumsCount > 0) {
            // Notify user about auto-creation
            alert(`Hệ thống đã tự động tạo ${createdAlbumsCount} Album mới trong Thư viện(Kèm mã số).`);
        }
        // ----------------------------------------

        const baseShoot = {
            type,
            conceptGroup: conceptGroup as ComboCategory,
            shootDate: date,
            personnel: {
                Photo: photoStaffId ? Number(photoStaffId) : undefined,
                Makeup: makeupStaffId ? Number(makeupStaffId) : undefined,
            },
            models,
            extraExpenses: expensesList,
            concepts,
            memberInfo: {},
        };

        const validId = existingShoot?.id || `cs-${Date.now()}`;
        const conceptNames = concepts.map(c => c.conceptName).join(', ');
        const notificationTitle = conceptNames || conceptGroup || 'Lịch chụp';

        if (existingShoot) {
            const updatedShoot = { ...existingShoot, ...baseShoot, editHistory: existingShoot.editHistory || [] };
            onSave(updatedShoot);
            notify('Cập nhật Concept', `Đã cập nhật lịch chụp: ${notificationTitle}`, 'Lịch chụp', 'success', `lich-lam-viec?conceptShootId=${validId}`);
        } else {
            const newShoot = { ...baseShoot, id: validId, editHistory: [] };
            // Cast to any to bypass strict Omit check if needed, or assume onSave handles it. 
            // In Schedule.tsx it expects ConceptShoot (with ID) so passing ID is actually correct/required.
            onSave(newShoot as any);
            notify('Tạo lịch mới', `Đã tạo lịch chụp: ${notificationTitle}`, 'Lịch chụp', 'success', `lich-lam-viec?conceptShootId=${validId}`);
        }
        onClose();
    };

    const inputClass = "block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-sm focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500";
    const labelClass = "block text-xs font-bold text-gray-500 uppercase mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            {lightboxItem && (
                <ImageDetailLightbox
                    isOpen={!!lightboxItem}
                    onClose={() => setLightboxItem(null)}
                    imageUrl={lightboxItem.imageUrl}
                    title={lightboxItem.name}
                    subtitle={`Kho: ${lightboxItem.variants[0]?.location || 'Chưa xác định'} `}
                    details={[{ label: 'Mã', value: lightboxItem.id }, { label: 'Màu', value: lightboxItem.details.color || 'N/A' }]}
                />
            )}
            {isCostumeModalOpen && activeConceptIndex !== null && activeModelId && (
                <CostumeSelectionModal
                    isOpen={isCostumeModalOpen}
                    onClose={() => setIsCostumeModalOpen(false)}
                    onSave={handleCostumeSave}
                    selectionMode="multi-quantity"
                    mode="selection"
                    alreadySelected={concepts[activeConceptIndex].costumesByModel?.[activeModelId] || []}
                    usageContext={{ contractId: existingShoot ? existingShoot.id : `TEMP - CONCEPT - ${Date.now()} `, startDate: date, endDate: date }}
                    initialFilters={{ category: 'Trang phục' }}
                />
            )}

            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-7xl m-4 flex flex-col max-h-[95vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app bg-app-bg/50 flex-shrink-0">
                    <h3 className="text-xl font-bold text-app-primary">{existingShoot ? 'Chi tiết Buổi chụp' : 'Lên kế hoạch Chụp Mẫu'}</h3>
                    {isReadOnlyCore && <p className="text-xs text-orange-600 italic mt-1">* Bạn đang ở chế độ xem chi tiết. Chỉ Giám đốc mới được chỉnh sửa thông tin chính.</p>}
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col flex-grow min-h-0">
                    <div className="p-6 space-y-8 overflow-y-auto flex-grow bg-white dark:bg-gray-900">
                        {/* 1. Basic Info */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                            <div>
                                <label className={labelClass}>Phân loại buổi chụp *</label>
                                <div className="flex gap-4 mt-1 bg-gray-50 dark:bg-gray-800 p-2 rounded border border-gray-300 dark:border-gray-600">
                                    <label className="flex items-center space-x-2 cursor-pointer"><input type="radio" name="shootType" checked={type === 'concept'} onChange={() => setType('concept')} className="h-4 w-4 text-blue-600" disabled={isReadOnlyCore} /><span className="text-sm font-medium">Concept Mẫu</span></label>
                                    <label className="flex items-center space-x-2 cursor-pointer"><input type="radio" name="shootType" checked={type === 'makeup'} onChange={() => setType('makeup')} className="h-4 w-4 text-pink-600" disabled={isReadOnlyCore} /><span className="text-sm font-medium">Mẫu Makeup</span></label>
                                </div>
                            </div>
                            <div>
                                <label className={labelClass}>Nhóm Concept *</label>
                                <select value={conceptGroup} onChange={e => setConceptGroup(e.target.value as ComboCategory)} className={inputClass} disabled={isReadOnlyCore || !!existingShoot} required>
                                    <option value="">-- Chọn Nhóm --</option>
                                    {(serviceCategories && serviceCategories.length > 0 ? serviceCategories : COMBO_CATEGORIES).map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div><label className={labelClass}>Ngày chụp *</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputClass} required disabled={isReadOnlyCore} /></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div><label className={labelClass}>Phụ trách Photo</label><SmartSearchSelect options={staffList.filter(s => s.team === 'Photo').map(s => ({ value: String(s.id), label: s.name }))} value={photoStaffId} onChange={setPhotoStaffId} placeholder="-- Chọn --" disabled={isReadOnlyCore} /></div>
                                <div><label className={labelClass}>Phụ trách Makeup</label><SmartSearchSelect options={staffList.filter(s => s.team === 'Makeup').map(s => ({ value: String(s.id), label: s.name }))} value={makeupStaffId} onChange={setMakeupStaffId} placeholder="-- Chọn --" disabled={isReadOnlyCore} /></div>
                            </div>
                        </div>

                        {/* 2. Models Section with Payment Detail */}
                        {conceptGroup && (
                            <div className="pt-2">
                                <div className="flex justify-between items-center mb-3 border-b pb-2">
                                    <h4 className="text-sm font-bold text-app-primary uppercase tracking-wide">Danh sách Mẫu ảnh & Chi phí</h4>
                                    {!isReadOnlyCore && <button type="button" onClick={addModel} className="text-xs text-white bg-blue-600 px-3 py-1.5 rounded hover:bg-blue-700 font-semibold">+ Thêm mẫu</button>}
                                </div>
                                <div className="space-y-4">
                                    {models.map((model, idx) => (
                                        <div key={idx} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm relative">
                                            {!isReadOnlyCore && <button type="button" onClick={() => removeModel(idx)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 p-1"><TrashIcon className="h-5 w-5" /></button>}

                                            <div className="lg:col-span-5 space-y-4">
                                                <div className="flex gap-4">
                                                    <div className="w-1/3">
                                                        <label className={labelClass}>Vai trò</label>
                                                        <select value={model.role} onChange={e => updateModel(idx, 'role', e.target.value)} className={inputClass} disabled={isReadOnlyCore}>
                                                            <option value="female_model">Mẫu Nữ</option>
                                                            <option value="male_model">Mẫu Nam</option>
                                                            <option value="bride">Cô dâu</option>
                                                            <option value="groom">Chú rể</option>
                                                        </select>
                                                    </div>
                                                    <div className="w-2/3">
                                                        <label className={labelClass}>Họ tên mẫu</label>
                                                        <input type="text" placeholder="Nhập tên mẫu..." value={model.name} onChange={e => updateModel(idx, 'name', e.target.value)} className={inputClass} required disabled={isReadOnlyCore} />
                                                    </div>
                                                </div>
                                                {isDirector && (
                                                    <div>
                                                        <label className={labelClass}>Link Facebook / Instagram</label>
                                                        <input type="text" placeholder="Dán link MXH..." value={model.facebookUrl || ''} onChange={e => updateModel(idx, 'facebookUrl', e.target.value)} className={inputClass} disabled={isReadOnlyCore} />
                                                    </div>
                                                )}
                                            </div>

                                            {/* Financials (Director & Reception) */}
                                            {canViewFinance && (
                                                <div className="lg:col-span-7 h-full">
                                                    <PaymentHistorySection
                                                        label="Chi phí thuê"
                                                        cost={Number(model.hiringCost)}
                                                        paid={Number(model.paidAmount || 0)}
                                                        proofImage={model.paymentProofUrl}
                                                        onCostChange={val => updateModel(idx, 'hiringCost', val)}
                                                        onPaidChange={val => updateModel(idx, 'paidAmount', val)}
                                                        onProofChange={url => updateModel(idx, 'paymentProofUrl', url)}
                                                        paymentMethod={model.paymentMethod}
                                                        payerId={model.payerId}
                                                        onMethodChange={val => updateModel(idx, 'paymentMethod', val)}
                                                        onPayerChange={val => updateModel(idx, 'payerId', val)}
                                                        staffList={staffList}
                                                        defaultPayerId={user?.id}
                                                        canEdit={!isReadOnlyCore}
                                                        expenses={expenses}
                                                        expenseId={existingShoot ? `exp - ${model.id} ` : undefined}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 3. Concepts & Costumes */}
                        {conceptGroup && (
                            <div className="pt-2 border-t border-app">
                                <div className="flex justify-between items-center mb-3">
                                    <h4 className="text-sm font-bold text-app-primary uppercase tracking-wide">Danh sách Concept & Trang phục ({concepts.length})</h4>
                                    {!isReadOnlyCore && <button type="button" onClick={addConcept} className="text-xs text-white bg-blue-600 px-3 py-1.5 rounded hover:bg-blue-700 font-semibold">+ Thêm Concept</button>}
                                </div>
                                <div className="space-y-6">
                                    {concepts.map((concept, idx) => (
                                        <div key={concept.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm relative">
                                            {!isReadOnlyCore && concepts.length > 1 && <button type="button" onClick={() => removeConcept(idx)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 p-1"><TrashIcon className="h-5 w-5" /></button>}

                                            {/* Concept Header */}
                                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
                                                <div className="md:col-span-5">
                                                    <label className={labelClass}>Tên Concept / Layout</label>
                                                    <div className="relative">
                                                        <input
                                                            type="text"
                                                            list={`concepts - ${conceptGroup} `}
                                                            value={concept.conceptName}
                                                            onChange={e => updateConcept(idx, 'conceptName', e.target.value)}
                                                            className={`${inputClass} font - bold text - blue - 700`}
                                                            placeholder="Nhập hoặc chọn Concept..."
                                                            disabled={isReadOnlyCore}
                                                        />
                                                        <datalist id={`concepts - ${conceptGroup} `}>
                                                            {existingConceptNamesInGroup.map(name => <option key={name} value={name} />)}
                                                        </datalist>
                                                        {duplicateConcepts.includes(concept.id) && <span className="text-[10px] text-orange-500 absolute -bottom-4 left-0">* Đã có trong thư viện</span>}
                                                    </div>
                                                </div>
                                                <div className="md:col-span-3">
                                                    <label className={labelClass}>Mã số</label>
                                                    <input
                                                        type="text"
                                                        value={concept.conceptCode || ''}
                                                        onChange={e => updateConcept(idx, 'conceptCode', e.target.value)}
                                                        className={`${inputClass} font - mono font - bold text - gray - 600 bg - gray - 100 text - center`}
                                                        placeholder="Mã..."
                                                        disabled
                                                        title="Mã số được tạo tự động theo tên Studio và thời gian"
                                                    />
                                                </div>
                                                <div className="md:col-span-4 grid grid-cols-2 gap-2">
                                                    <div><label className={labelClass}>Bắt đầu</label><TimeInput value={concept.startTime} onChange={v => updateConcept(idx, 'startTime', v)} disabled={isReadOnlyCore} /></div>
                                                    <div><label className={labelClass}>Kết thúc</label><TimeInput value={concept.endTime} onChange={v => updateConcept(idx, 'endTime', v)} disabled={isReadOnlyCore} /></div>
                                                </div>
                                            </div>

                                            {/* Costumes Selection per Model */}
                                            <div className="bg-gray-50 dark:bg-gray-900/50 p-3 rounded border border-gray-100 dark:border-gray-700/50">
                                                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-2">Trang phục & Phụ kiện sử dụng</label>
                                                <div className="space-y-3">
                                                    {models.map(model => {
                                                        const selectedItems = concept.costumesByModel?.[model.id] || [];
                                                        return (
                                                            <div key={model.id} className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                                                                <div className="w-32 flex-shrink-0">
                                                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300 block">{model.name || '(Chưa đặt tên)'}</span>
                                                                    <span className="text-[10px] text-gray-400">({model.role === 'female_model' ? 'Nữ' : model.role === 'male_model' ? 'Nam' : model.role})</span>
                                                                </div>

                                                                <div className="flex-grow flex flex-wrap gap-2 items-center">
                                                                    {selectedItems.length > 0 ? (
                                                                        selectedItems.map((item, i) => {
                                                                            const rawId = (item as any).inventoryItemId || item.itemId;
                                                                            const inventoryItem = inventoryItems.find(x => x.id === rawId || x.id.toString().trim() === rawId?.toString().trim());
                                                                            return (
                                                                                <div key={i} className="flex items-center gap-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 pl-1 pr-2 py-1 rounded-md shadow-sm group relative">
                                                                                    {inventoryItem?.imageUrl ? (
                                                                                        <img
                                                                                            src={inventoryItem.imageUrl}
                                                                                            alt={rawId}
                                                                                            className="w-10 h-10 object-cover rounded cursor-pointer border border-gray-200"
                                                                                            onClick={(e) => { e.stopPropagation(); setLightboxItem(inventoryItem); }}
                                                                                        />
                                                                                    ) : (
                                                                                        <div className="w-10 h-10 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center text-xs text-gray-400">No Img</div>
                                                                                    )}

                                                                                    <div className="flex flex-col">
                                                                                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400 font-mono cursor-pointer hover:underline" onClick={() => setLightboxItem(inventoryItem || null)}>{rawId || 'N/A'}</span>
                                                                                        <span className="text-[10px] text-gray-600 dark:text-gray-300 truncate max-w-[120px]" title={inventoryItem?.name}>{inventoryItem?.name || 'Sản phẩm không tồn tại'}</span>
                                                                                    </div>

                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={(e) => { e.stopPropagation(); setLightboxItem(inventoryItem || null); }}
                                                                                        className="text-gray-400 hover:text-blue-500 p-1"
                                                                                        title="Xem ảnh"
                                                                                    >
                                                                                        <EyeIcon className="h-4 w-4" />
                                                                                    </button>
                                                                                </div>
                                                                            );
                                                                        })
                                                                    ) : (
                                                                        <span className="text-xs text-gray-400 italic">Chưa chọn trang phục</span>
                                                                    )}

                                                                    <button type="button" onClick={() => openCostumeSelection(idx, model.id)} className="ml-2 text-xs text-white bg-blue-500 hover:bg-blue-600 px-3 py-1.5 rounded-full shadow transition-colors flex items-center gap-1 font-medium">
                                                                        <PlusIcon className="h-3 w-3" /> Chọn đồ
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 4. Extra Expenses */}
                        <div className="pt-2 border-t border-app">
                            <div className="flex justify-between items-center mb-3">
                                <h4 className="text-sm font-bold text-app-primary uppercase tracking-wide">Chi phí phát sinh (Ăn uống, đi lại...)</h4>
                                <button type="button" onClick={addExpense} className="text-xs text-white bg-gray-600 px-3 py-1.5 rounded hover:bg-gray-700 font-semibold">+ Thêm phí</button>
                            </div>
                            <div className="space-y-4">
                                {expensesList.map((expense, idx) => (
                                    <div key={idx} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white dark:bg-gray-800 p-3 rounded border border-gray-200 dark:border-gray-700 relative">
                                        <button type="button" onClick={() => removeExpense(idx)} className="absolute top-1 right-1 text-red-400 hover:text-red-600"><TrashIcon className="h-4 w-4" /></button>

                                        <div className="lg:col-span-5">
                                            <label className={labelClass}>Nội dung chi</label>
                                            <input type="text" placeholder="VD: Cơm trưa, Taxi..." value={expense.description} onChange={e => updateExpense(idx, 'description', e.target.value)} className={inputClass} required />
                                        </div>

                                        <div className="lg:col-span-7 h-full">
                                            <PaymentHistorySection
                                                label="Số tiền"
                                                cost={Number(expense.amount)}
                                                paid={Number(expense.paidAmount || 0)}
                                                proofImage={expense.paymentProofUrl}
                                                onCostChange={val => updateExpense(idx, 'amount', val)}
                                                onPaidChange={val => updateExpense(idx, 'paidAmount', val)}
                                                onProofChange={url => updateExpense(idx, 'paymentProofUrl', url)}
                                                paymentMethod={expense.paymentMethod}
                                                payerId={expense.payerId}
                                                onMethodChange={val => updateExpense(idx, 'paymentMethod', val)}
                                                onPayerChange={val => updateExpense(idx, 'payerId', val)}
                                                staffList={staffList}
                                                defaultPayerId={user?.id}
                                                canEdit={!isReadOnlyCore} // Restrict editing based on role
                                                expenses={expenses}
                                                expenseId={existingShoot ? `exp - extra - ${existingShoot.id} -${idx} ` : undefined}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {expensesList.length === 0 && <p className="text-sm text-gray-400 italic text-center py-2">Chưa có chi phí phát sinh.</p>}
                            </div>
                        </div>

                        {/* 5. Financial Summary */}
                        {canViewFinance && (
                            <div className="mt-8 p-5 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm">
                                <h4 className="text-sm font-bold text-gray-800 dark:text-white border-b border-gray-300 dark:border-gray-600 pb-3 mb-4 uppercase tracking-wider flex items-center gap-2">
                                    <BanknotesIcon className="h-5 w-5 text-green-600" /> Tổng hợp tài chính
                                </h4>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                                    <div className="flex flex-col">
                                        <span className="text-gray-500 text-xs uppercase font-bold">Tổng chi phí dự kiến</span>
                                        <span className="text-2xl font-bold text-app-primary">{totalEstimate.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-gray-500 text-xs uppercase font-bold">Đã thanh toán</span>
                                        <span className="text-2xl font-bold text-green-600">{totalPaid.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-gray-500 text-xs uppercase font-bold">Công nợ còn lại</span>
                                        <span className={`text - 2xl font - bold ${totalRemaining > 0 ? 'text-red-600' : 'text-gray-400'} `}>{totalRemaining.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t border-gray-300 dark:border-gray-600 border-dashed text-[11px] text-gray-500 italic">
                                    * Hệ thống sẽ tự động tạo các phiếu chi trong mục Tài chính tương ứng với từng Mẫu và Khoản mục phát sinh (kèm thông tin người chi hộ nếu có).
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app space-x-3 flex-shrink-0">
                        <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-sm font-bold text-gray-700">Hủy</button>
                        <button type="submit" className="px-8 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 shadow-md transition-transform active:scale-95 disabled:bg-gray-400 disabled:cursor-not-allowed">Lưu & Cập nhật</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddConceptShootModal;