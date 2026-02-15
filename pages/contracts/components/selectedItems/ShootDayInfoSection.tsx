
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ComboPackage, ShootDayInfo, Staff, Team, ConceptSelection, CostumeSelection, ComboCategory, CustomerInfo, SelectedItemCostume, GalleryAlbum, StudioWeddingDetails } from '../../../../types';
import { useContracts, useInventory, usePersonnel } from '../../../../contexts/AppContext';
import CostumeSelectionModal from './CostumeSelectionModal';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import { TimeInput } from '../shared/FormControls';
import { useAuth } from '../../../../contexts/AuthContext';
import { useNotification } from '../../../../contexts/NotificationContext';
import { LightBulbIcon, DocumentTextIcon, EyeIcon, XMarkIcon, ArrowsPointingOutIcon, PhotoIcon, CameraIcon, TshirtIcon, PencilIcon, SparklesIcon, PlusIcon, CalendarDaysIcon, ClockIcon, CheckBadgeIcon, MapPinIcon } from '../shared/Icons';
import StaffConflictAlert from '../../../../components/StaffConflictAlert';
import CurrencyInput from '../../../../components/CurrencyInput';
import { formatContractDisplayId } from '../../../../utils/textUtils';

interface ShootDayInfoSectionProps {
    pkg: ComboPackage;
    shootDayInfo: ShootDayInfo;
    memberInfo: Record<string, any>;
    onShootDayInfoChange: (newInfo: ShootDayInfo) => void;
    focusField?: string | null;
    contractId: string;
    canEditPhoto: boolean;
    canEditMakeup: boolean;
    canEditCostumes: boolean;
    // New permissions
    canAssignPhoto: boolean;
    canAssignMakeup: boolean;
    onAddPriceAdjustment?: (amount: number, reason: string) => void;
    studioWeddingDetails?: StudioWeddingDetails; // Added for date suggestion
    onConfirmCompletion?: (team: 'Photo' | 'Makeup' | 'Reception', staffId?: number) => void;
    isCreating?: boolean; // New prop to hide validation during creation
}

// ... (AlbumQuickViewModal and ConceptPickerModal remain unchanged) ...
const AlbumQuickViewModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    album: GalleryAlbum;
}> = ({ isOpen, onClose, album }) => {
    const [zoomedImage, setZoomedImage] = useState<string | null>(null);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/90 z-[200] flex justify-center items-center p-4 animate-fade-in" onClick={onClose}>
            {/* Zoom Overlay */}
            {zoomedImage && (
                <div className="fixed inset-0 bg-black z-[210] flex items-center justify-center p-4" onClick={(e) => { e.stopPropagation(); setZoomedImage(null); }}>
                    <button className="absolute top-4 right-4 text-white p-2 rounded-full bg-white/20 hover:bg-white/40"><XMarkIcon className="h-6 w-6" /></button>
                    <img src={zoomedImage} alt="Zoom" className="max-w-full max-h-full object-contain" />
                </div>
            )}

            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden relative" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start bg-gray-50 dark:bg-gray-800 shrink-0">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <LightBulbIcon className="h-5 w-5 text-yellow-500" />
                            {album.name}
                        </h3>
                        <div className="flex gap-2 mt-1">
                            <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold uppercase">{album.category}</span>
                            {album.style && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-bold uppercase">{album.style}</span>}
                            {album.conceptCode && <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono border border-gray-200 font-bold">{album.conceptCode}</span>}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors">
                        <XMarkIcon className="h-6 w-6 text-gray-500" />
                    </button>
                </div>

                <div className="flex-grow overflow-y-auto p-4 bg-gray-100 dark:bg-black/50">
                    {album.images.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <PhotoIcon className="h-12 w-12 mb-2 opacity-20" />
                            <p>Chưa có hình ảnh nào trong album này.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {album.images.map((img, idx) => (
                                <div
                                    key={idx}
                                    className="group relative aspect-[2/3] bg-gray-200 rounded-lg overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all hover:ring-2 hover:ring-blue-500"
                                    onClick={() => setZoomedImage(img)}
                                >
                                    <img src={img} alt={`Concept ${idx}`} className="w-full h-full object-cover" loading="lazy" />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                                        <ArrowsPointingOutIcon className="h-6 w-6 text-white drop-shadow-lg" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- NEW COMPONENT: Concept Picker Modal (Selector) ---
const ConceptPickerModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    albums: GalleryAlbum[];
    onSelect: (albumId: string) => void;
    category: string;
}> = ({ isOpen, onClose, albums, onSelect, category }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-[200] flex justify-center items-center p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-800">
                    <div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white">Chọn Concept từ Thư viện</h3>
                        <p className="text-sm text-gray-500">Danh mục: <span className="font-bold text-blue-600">{category}</span></p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"><XMarkIcon className="h-6 w-6" /></button>
                </div>

                <div className="flex-grow overflow-y-auto p-6 bg-gray-100 dark:bg-black/50">
                    {albums.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <PhotoIcon className="h-16 w-16 mb-4 opacity-20" />
                            <p>Không tìm thấy concept nào thuộc danh mục "{category}".</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                            {albums.map(album => (
                                <div
                                    key={album.id}
                                    onClick={() => { onSelect(album.id); onClose(); }}
                                    className="group bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-sm hover:shadow-xl cursor-pointer border border-transparent hover:border-blue-500 transition-all transform hover:-translate-y-1 flex flex-col h-full"
                                >
                                    <div className="aspect-[2/3] relative bg-gray-200">
                                        <img
                                            src={album.coverImage || album.images[0] || 'https://via.placeholder.com/300?text=No+Image'}
                                            alt={album.name}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                            <span className="opacity-0 group-hover:opacity-100 bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg transform scale-90 group-hover:scale-100 transition-all">
                                                Chọn Concept này
                                            </span>
                                        </div>
                                        {album.conceptCode && (
                                            <span className="absolute top-2 left-2 bg-yellow-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                                                {album.conceptCode}
                                            </span>
                                        )}
                                    </div>
                                    <div className="p-3">
                                        <h4 className="font-bold text-sm text-gray-800 dark:text-white line-clamp-2 leading-tight">{album.name}</h4>
                                        <p className="text-xs text-gray-500 mt-1">{album.style || 'Style khác'}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// --- NEW COMPONENT: Add Concept Modal ---
const AddConceptModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (mode: 'free' | 'paid', price: number, discount: number, conceptId: string) => void;
    conceptOptions: { value: string; label: string }[];
}> = ({ isOpen, onClose, onSave, conceptOptions }) => {
    const [chargeMode, setChargeMode] = useState<'free' | 'paid'>('paid');
    const [price, setPrice] = useState(1000000); // Default 1M
    const [discount, setDiscount] = useState(0);
    const [conceptId, setConceptId] = useState('');

    if (!isOpen) return null;

    const handleSave = () => {
        onSave(chargeMode, price, discount, conceptId || 'custom');
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/70 z-[150] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-fade-in-up">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">Thêm Concept Chụp</h3>
                    <button onClick={onClose}><XMarkIcon className="h-5 w-5 text-gray-400" /></button>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Chọn Concept</label>
                        <SmartSearchSelect
                            value={conceptId}
                            onChange={setConceptId}
                            options={conceptOptions}
                            placeholder="Nhập tên hoặc chọn từ danh sách..."
                            className="block w-full p-2 border rounded-md"
                        />
                    </div>

                    <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Hình thức thêm</label>
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    checked={chargeMode === 'paid'}
                                    onChange={() => setChargeMode('paid')}
                                    className="text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Tính phí</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="radio"
                                    checked={chargeMode === 'free'}
                                    onChange={() => setChargeMode('free')}
                                    className="text-green-600 focus:ring-green-500"
                                />
                                <span className="text-sm font-medium text-green-700 dark:text-green-300">Miễn phí (Tặng/Đổi)</span>
                            </label>
                        </div>
                    </div>

                    {chargeMode === 'paid' && (
                        <div className="grid grid-cols-2 gap-4 animate-fade-in">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Đơn giá (VND)</label>
                                <CurrencyInput
                                    value={String(price)}
                                    onChange={(v) => setPrice(Number(v))}
                                    className="w-full p-2 border rounded font-bold text-blue-600"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1">Giảm giá (VND)</label>
                                <CurrencyInput
                                    value={String(discount)}
                                    onChange={(v) => setDiscount(Number(v))}
                                    className="w-full p-2 border rounded text-red-500"
                                    placeholder="0"
                                />
                            </div>
                            <div className="col-span-2 text-right">
                                <span className="text-sm font-bold">Thành tiền: {(Math.max(0, price - discount)).toLocaleString()} đ</span>
                            </div>
                        </div>
                    )}

                    {chargeMode === 'free' && (
                        <p className="text-xs text-orange-600 italic bg-orange-50 p-2 rounded border border-orange-200">
                            * Lưu ý: Concept miễn phí sẽ KHÔNG được tính vào lương sản phẩm cho nhân sự (Photo/Makeup).
                        </p>
                    )}
                </div>

                <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded text-sm font-bold text-gray-700 hover:bg-gray-300">Hủy</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-blue-600 rounded text-sm font-bold text-white hover:bg-blue-700 shadow-sm">Thêm vào HĐ</button>
                </div>
            </div>
        </div>
    );
}


const parseMembers = (memberInfo: Record<string, any>, pkgCategory: string): { id: string; name: string }[] => {
    const singlePersonPackages = ['Sinh Nhật', 'Bầu', 'Concept'];
    if (singlePersonPackages.includes(pkgCategory)) {
        return [{ id: 'main_character', name: 'Nhân vật chính' }];
    }

    switch (pkgCategory) {
        case 'Cưới Studio':
        case 'Couple':
            return [
                { id: 'groom', name: memberInfo.groomName || 'Chú rể' },
                { id: 'bride', name: memberInfo.brideName || 'Cô dâu' },
            ];
        case 'Gia đình':
            if (!memberInfo.members) return [];
            const counts: Record<string, number> = {};
            return memberInfo.members.map((m: any, i: number) => {
                const role = m.role === 'Khác' ? (m.customRole || 'Thành viên') : (m.role || 'Thành viên');
                counts[role] = (counts[role] || 0) + 1;
                const rolesWithSameName = memberInfo.members.filter((mem: any) => mem.role === m.role).length;
                const name = rolesWithSameName > 1 ? `${role} ${counts[role]}` : role;
                return { id: `member_${i}`, name };
            });
        case 'Baby':
            if (!memberInfo.babies) return [];
            return memberInfo.babies.map((_: any, i: number) => ({ id: `baby_${i}`, name: `Bé ${i + 1}` }));
        default:
            if (!memberInfo.members) return [];
            return memberInfo.members.map((m: any, i: number) => ({ id: `member_${i}`, name: m.role || `Thành viên ${i + 1}` }));
    }
};

const isFemaleMember = (member: { id: string; name: string }, pkgCategory: ComboCategory, memberInfo: CustomerInfo | Record<string, any>): boolean => {
    const singlePersonPackages: ComboCategory[] = ['Bầu', 'Sinh Nhật', 'Concept', 'Kỷ yếu'];
    if (singlePersonPackages.includes(pkgCategory)) {
        return true;
    }

    switch (pkgCategory) {
        case 'Cưới Studio':
        case 'Couple':
            return member.id === 'bride';
        case 'Gia đình':
            const memberIndex = parseInt(member.id.split('_')[1], 10);
            const role = (memberInfo as any).members?.[memberIndex]?.role;
            return ['Bà', 'Mẹ', 'Con gái lớn', 'Con gái nhỏ', 'Dì', 'Cô'].includes(role);
        case 'Baby':
            const babyIndex = parseInt(member.id.split('_')[1], 10);
            const gender = (memberInfo as any).babies?.[babyIndex]?.gender;
            return gender === 'Bé gái';
        default:
            return false;
    }
}

// --- COLOR PALETTE FOR MEMBERS (Matches MemberInfoSection) ---
const MEMBER_COLORS = [
    { bg: 'bg-blue-50 dark:bg-blue-900/20', border: 'border-blue-200 dark:border-blue-800', header: 'text-blue-700 dark:text-blue-300', inputBg: 'bg-white' },
    { bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', header: 'text-emerald-700 dark:text-emerald-300', inputBg: 'bg-white' },
    { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', header: 'text-amber-700 dark:text-amber-300', inputBg: 'bg-white' },
    { bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-200 dark:border-purple-800', header: 'text-purple-700 dark:text-purple-300', inputBg: 'bg-white' },
    { bg: 'bg-rose-50 dark:bg-rose-900/20', border: 'border-rose-200 dark:border-rose-800', header: 'text-rose-700 dark:text-rose-300', inputBg: 'bg-white' },
    { bg: 'bg-cyan-50 dark:bg-cyan-900/20', border: 'border-cyan-200 dark:border-cyan-800', header: 'text-cyan-700 dark:text-cyan-300', inputBg: 'bg-white' },
];

const ShootDayInfoSection: React.FC<ShootDayInfoSectionProps> = ({
    pkg,
    shootDayInfo,
    memberInfo,
    onShootDayInfoChange,
    focusField,
    contractId,
    canEditPhoto,
    canEditMakeup,
    canEditCostumes,
    canAssignPhoto,
    canAssignMakeup,
    onAddPriceAdjustment,
    studioWeddingDetails,
    onConfirmCompletion,
    isCreating = false // Default to false
}) => {
    const [localInfo, setLocalInfo] = useState<ShootDayInfo>(shootDayInfo);
    const { galleryAlbums, conceptShoots, contracts } = useContracts();
    const { staffList } = usePersonnel();
    const { user } = useAuth();
    const { notifyDepartment } = useNotification();

    // Get current contract for display ID with Zalo suffix
    const currentContract = contracts.find(c => c.id === contractId);
    const displayContractId = formatContractDisplayId(currentContract, contractId);

    // State for Viewing and Picking
    const [previewAlbum, setPreviewAlbum] = useState<GalleryAlbum | null>(null);
    const [pickerState, setPickerState] = useState<{ isOpen: boolean; conceptIndex: number }>({ isOpen: false, conceptIndex: -1 });
    const [isAddConceptModalOpen, setIsAddConceptModalOpen] = useState(false);

    const relevantGroup = pkg.category;
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';

    // Filter available concepts from Gallery (Albums)
    const availableConcepts = useMemo(() => {
        return galleryAlbums.filter(album => album.category === relevantGroup && album.status === 'published');
    }, [galleryAlbums, relevantGroup]);

    const conceptOptions = useMemo(() => {
        const options = availableConcepts.map(c => ({
            value: c.id,
            label: c.conceptCode ? `${c.name} - ${c.conceptCode}` : c.name
        }));
        options.push({ value: 'custom', label: 'Khác (Tự lên ý tưởng)' });
        return options;
    }, [availableConcepts]);

    const [costumeModalState, setCostumeModalState] = useState<{
        isOpen: boolean;
        conceptIndex: number;
        memberId: string;
        usageContext: {
            contractId: string;
            startDate: string;
            endDate: string;
            eventDate?: string;
            startTime?: string;
            endTime?: string;
        }
    }>({
        isOpen: false,
        conceptIndex: 0,
        memberId: '',
        usageContext: { contractId: '', startDate: '', endDate: '' }
    });

    const makeupArtists = staffList.filter(s => s.team === 'Makeup' || (s.secondaryTeams || []).includes('Makeup'));

    const relevantMakeupLayouts = useMemo(() => {
        return galleryAlbums.filter(album => album.customStyle === 'Layout Makeup' && album.category === pkg.category);
    }, [galleryAlbums, pkg.category]);

    const containerRef = useRef<HTMLDivElement>(null);
    const defaultMakeupPackages: ComboCategory[] = ['Cưới Studio', 'Bầu', 'Sinh Nhật', 'Concept', 'Couple', 'Kỷ yếu', 'Gia đình'];

    // ... (Effect logic) ...
    useEffect(() => {
        if (focusField && focusField.startsWith('shootDayInfo') && containerRef.current) {
            const timer = setTimeout(() => {
                const element = containerRef.current?.querySelector<HTMLElement>(`[data-focus-id="${focusField}"]`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                    let targetElement = element;
                    if (element.tagName === 'DIV') {
                        const focusableChild = element.querySelector<HTMLElement>('input, select, textarea, button');
                        if (focusableChild) targetElement = focusableChild;
                    }
                    targetElement.classList.add('field-highlight');
                    targetElement.focus({ preventScroll: true });
                    setTimeout(() => { if (targetElement.isConnected) targetElement.classList.remove('field-highlight'); }, 1500);
                }
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [focusField]);

    useEffect(() => { setLocalInfo(shootDayInfo); }, [shootDayInfo]);

    useEffect(() => {
        const calculatedEndTime = () => {
            if (localInfo.date && localInfo.startTime) {
                try {
                    const [hours, minutes] = localInfo.startTime.split(':').map(Number);
                    if (isNaN(hours) || isNaN(minutes)) return localInfo.endTime || '';
                    const startDate = new Date(`${localInfo.date}T${localInfo.startTime}`);
                    const durationInMs = pkg.shootInfo.duration * 60 * 60 * 1000;
                    const endDate = new Date(startDate.getTime() + durationInMs);
                    return endDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
                } catch (e) { return ''; }
            }
            return localInfo.endTime || '';
        };
        const endTime = calculatedEndTime();
        if (endTime !== localInfo.endTime) { handleFieldChange('endTime', endTime); }
    }, [localInfo.date, localInfo.startTime, pkg.shootInfo.duration]);

    const members = useMemo(() => parseMembers(memberInfo, pkg.category), [memberInfo, pkg.category]);

    useEffect(() => {
        const conceptsWithSyncedMakeup = localInfo.concepts.map(concept => {
            const newAssignments: { [key: string]: any } = {};
            let isChanged = false;
            members.forEach(member => {
                const existing = concept.makeupAssignments?.[member.id];
                if (existing) { newAssignments[member.id] = existing; } else {
                    isChanged = true;
                    const isEnabledByDefault = defaultMakeupPackages.includes(pkg.category) && isFemaleMember(member, pkg.category, memberInfo);
                    newAssignments[member.id] = { enabled: isEnabledByDefault, staffId: undefined, layoutId: isEnabledByDefault ? '' : undefined };
                }
            });
            if (concept.makeupAssignments && Object.keys(concept.makeupAssignments).length !== members.length) isChanged = true;
            if (isChanged) return { ...concept, makeupAssignments: newAssignments };
            return concept;
        });
        if (JSON.stringify(conceptsWithSyncedMakeup) !== JSON.stringify(localInfo.concepts)) {
            onShootDayInfoChange({ ...localInfo, concepts: conceptsWithSyncedMakeup });
        }
    }, [members, pkg.category, localInfo.concepts, onShootDayInfoChange, memberInfo]);


    const handleFieldChange = (field: keyof ShootDayInfo, value: any) => {
        const newInfo = { ...localInfo, [field]: value };
        setLocalInfo(newInfo);
        onShootDayInfoChange(newInfo);

        // --- SEND NOTIFICATION FOR DATE/TIME CHANGES ---
        if ((field === 'date' || field === 'startTime') && localInfo[field] !== value) {
            const assignedStaffIds: number[] = [];
            const assignedStaffNames: string[] = [];

            // Collect all assigned personnel
            if (localInfo.personnel.Photo) {
                assignedStaffIds.push(localInfo.personnel.Photo);
                const staff = staffList.find(s => s.id === localInfo.personnel.Photo);
                assignedStaffNames.push(`Photo: ${staff?.name || 'N/A'}`);
            }
            if (localInfo.personnel.Makeup) {
                assignedStaffIds.push(localInfo.personnel.Makeup);
                const staff = staffList.find(s => s.id === localInfo.personnel.Makeup);
                assignedStaffNames.push(`Makeup: ${staff?.name || 'N/A'}`);
            }
            if (localInfo.personnel['Lễ Tân']) {
                assignedStaffIds.push(localInfo.personnel['Lễ Tân']);
                const staff = staffList.find(s => s.id === localInfo.personnel['Lễ Tân']);
                assignedStaffNames.push(`Lễ Tân: ${staff?.name || 'N/A'}`);
            }

            // Format change info with BEFORE/AFTER
            const oldValue = localInfo[field];
            const formattedOldValue = field === 'date' && oldValue
                ? new Date(oldValue).toLocaleDateString('vi-VN')
                : oldValue || 'Chưa có';
            const formattedNewValue = field === 'date'
                ? new Date(value).toLocaleDateString('vi-VN')
                : value;
            const changeType = field === 'date' ? 'ngày chụp' : 'giờ bắt đầu';

            // Notify each assigned staff member
            assignedStaffIds.forEach(staffId => {
                const staff = staffList.find(s => s.id === staffId);
                const department = staff?.team === 'Photo' ? 'Photo' : staff?.team === 'Makeup' ? 'Makeup' : 'Lễ Tân';

                notifyDepartment({
                    title: `Thay đổi lịch: ${changeType}`,
                    message: `HĐ ${displayContractId}: ${formattedOldValue} → ${formattedNewValue}`,
                    department: department as any,
                    action: 'schedule_time_changed',
                    type: 'warning',
                    link: `hop-dong#id=${contractId}&focus=shootDayInfo`,
                    targetUserId: String(staffId)
                });
            });

            // --- NOTIFY DIRECTORS (GĐ/PGĐ) - ONLY 1 CONSOLIDATED NOTIFICATION ---
            const directorIds = [...new Set(
                staffList
                    .filter(s => s.title === 'Giám Đốc' || s.title === 'Phó giám đốc')
                    .map(s => s.id)
            )].filter(id => !assignedStaffIds.includes(id));

            // Build consolidated message with staff list
            const staffList = assignedStaffNames.length > 0 ? ` | Nhân sự: ${assignedStaffNames.join(', ')}` : '';

            // Send only ONE notification for all directors
            if (directorIds.length > 0) {
                const firstDirectorId = directorIds[0];
                notifyDepartment({
                    title: `[Lịch] Thay đổi ${changeType}`,
                    message: `HĐ ${displayContractId}: ${formattedOldValue} → ${formattedNewValue}${staffList}`,
                    department: 'Chung',
                    action: 'schedule_time_changed',
                    type: 'warning',
                    link: `hop-dong#id=${contractId}&focus=shootDayInfo`,
                    targetUserId: String(firstDirectorId) // Target one director, others see via 'Chung' dept
                });
            }
        }
    };

    const handlePersonnelChange = (team: Team, staffId: string) => {
        const oldStaffId = localInfo.personnel[team as keyof typeof localInfo.personnel];
        const newStaffIdNum = staffId ? Number(staffId) : undefined;
        const newPersonnel = { ...localInfo.personnel, [team]: newStaffIdNum };
        handleFieldChange('personnel', newPersonnel);

        // Helper: Get all directors (GĐ/PGĐ) to notify
        const getDirectorIds = (): number[] => {
            return staffList
                .filter(s => s.title === 'Giám Đốc' || s.title === 'Phó giám đốc')
                .map(s => s.id);
        };

        const formattedDate = localInfo.date ? new Date(localInfo.date).toLocaleDateString('vi-VN') : 'Chưa có ngày';
        const department = team === 'Photo' ? 'Photo' : team === 'Makeup' ? 'Makeup' : 'Lễ Tân';

        // Check if this is a replacement or new assignment
        const isReplacement = oldStaffId && newStaffIdNum !== oldStaffId;

        // --- SEND NOTIFICATION TO NEW STAFF ---
        if (newStaffIdNum && newStaffIdNum !== oldStaffId) {
            const newStaff = staffList.find(s => s.id === newStaffIdNum);
            const oldStaff = oldStaffId ? staffList.find(s => s.id === oldStaffId) : null;

            // ONE notification for new staff (with replacement note if applicable)
            notifyDepartment({
                title: `Phân công lịch mới: ${team}`,
                message: `HĐ ${displayContractId} - Ngày ${formattedDate}${localInfo.startTime ? ` lúc ${localInfo.startTime}` : ''}${isReplacement ? ` (Thay ${oldStaff?.name || 'nhân sự cũ'})` : ''}`,
                department: department as any,
                action: 'schedule_assigned',
                type: 'info',
                link: `hop-dong#id=${contractId}&focus=shootDayInfo`,
                targetUserId: String(newStaffIdNum)
            });

            // --- NOTIFY DIRECTORS - ONLY ONE notification targeted to first director ---
            // All directors will see it via department='Chung' filter, no need for multiple
            const directorIds = [...new Set(getDirectorIds())].filter(id => id !== newStaffIdNum);
            if (directorIds.length > 0) {
                const firstDirectorId = directorIds[0];
                notifyDepartment({
                    title: `[${team}] ${isReplacement ? 'Đổi nhân sự' : 'Phân công mới'}`,
                    message: isReplacement
                        ? `HĐ ${displayContractId}: ${oldStaff?.name || '?'} → ${newStaff?.name || '?'} | Ngày ${formattedDate}`
                        : `${newStaff?.name || 'Nhân sự'} nhận HĐ ${displayContractId} - Ngày ${formattedDate}`,
                    department: 'Chung',
                    action: isReplacement ? 'personnel_changed' : 'schedule_assigned',
                    type: isReplacement ? 'warning' : 'info',
                    link: `hop-dong#id=${contractId}&focus=shootDayInfo`,
                    targetUserId: String(firstDirectorId) // Target one director, others see via 'Chung' dept
                });
            }
        }

        // --- NOTIFY OLD STAFF IF REPLACED ---
        if (isReplacement && oldStaffId) {
            const newStaff = staffList.find(s => s.id === newStaffIdNum);

            notifyDepartment({
                title: `Thay đổi phân công: ${team}`,
                message: `Bạn đã được thay thế khỏi HĐ ${displayContractId}. Người mới: ${newStaff?.name || 'Chưa xác định'}`,
                department: department as any,
                action: 'personnel_changed',
                type: 'warning',
                link: `hop-dong#id=${contractId}&focus=shootDayInfo`,
                targetUserId: String(oldStaffId)
            });
        }
    };

    const handleConceptChange = (index: number, field: keyof Omit<ConceptSelection, 'costumes' | 'makeupAssignments'>, value: any) => {
        const newConcepts = [...localInfo.concepts];
        (newConcepts[index] as any)[field] = value;
        if (field === 'conceptId' && value !== 'custom') {
            newConcepts[index].customConceptDescription = '';
        }
        handleFieldChange('concepts', newConcepts);
    };

    // --- HANDLER FOR PICKER ---
    const handlePickerSelect = (albumId: string) => {
        if (pickerState.conceptIndex >= 0) {
            handleConceptChange(pickerState.conceptIndex, 'conceptId', albumId);
        }
    };

    const handleCostumeChange = (conceptIndex: number, memberId: string, value: Partial<CostumeSelection>) => {
        const newConcepts = [...localInfo.concepts];
        const concept = newConcepts[conceptIndex];
        if (!concept.costumes) concept.costumes = {};
        concept.costumes[memberId] = { ...(concept.costumes[memberId] || { type: 'self', items: [] }), ...value };
        handleFieldChange('concepts', newConcepts);
    };

    // --- Updated handleMakeupAssignmentChange with Auto-Suggestion Logic ---
    const handleMakeupAssignmentChange = (conceptIndex: number, memberId: string, field: 'enabled' | 'staffId' | 'layoutId', value: any) => {
        const newConcepts = JSON.parse(JSON.stringify(localInfo.concepts));
        const concept = newConcepts[conceptIndex];
        if (!concept.makeupAssignments) concept.makeupAssignments = {};
        if (!concept.makeupAssignments[memberId]) concept.makeupAssignments[memberId] = { enabled: false };

        (concept.makeupAssignments[memberId] as any)[field] = value;

        if (field === 'enabled' && !value) {
            concept.makeupAssignments[memberId].staffId = undefined;
            concept.makeupAssignments[memberId].layoutId = undefined;
        }

        // AUTO-SUGGESTION: Propagate Staff ID from Concept 1 (index 0) to subsequent concepts
        if (conceptIndex === 0 && field === 'staffId' && value) {
            for (let i = 1; i < newConcepts.length; i++) {
                const nextConcept = newConcepts[i];
                if (!nextConcept.makeupAssignments) nextConcept.makeupAssignments = {};

                // Ensure assignment object exists
                if (!nextConcept.makeupAssignments[memberId]) nextConcept.makeupAssignments[memberId] = { enabled: true };

                // Only update if it's enabled and currently empty/unassigned
                if (nextConcept.makeupAssignments[memberId].enabled && !nextConcept.makeupAssignments[memberId].staffId) {
                    nextConcept.makeupAssignments[memberId].staffId = value;
                }
            }
        }

        handleFieldChange('concepts', newConcepts);
    };

    const handleSaveCostumes = (items: SelectedItemCostume[]) => {
        const { conceptIndex, memberId } = costumeModalState;
        handleCostumeChange(conceptIndex, memberId, { items });
        setCostumeModalState(prev => ({ ...prev, isOpen: false }));
    };

    const handleAddNewConcept = (mode: 'free' | 'paid', price: number, discount: number, conceptId: string) => {
        const newConcept: ConceptSelection = {
            conceptId: conceptId,
            customConceptDescription: conceptId === 'custom' ? 'Concept phát sinh' : '',
            costumes: {},
            makeupAssignments: {},
            isFree: mode === 'free'
        };

        const newConcepts = [...localInfo.concepts, newConcept];
        handleFieldChange('concepts', newConcepts);

        if (mode === 'paid' && onAddPriceAdjustment) {
            const finalPrice = Math.max(0, price - discount);
            if (finalPrice > 0) {
                onAddPriceAdjustment(finalPrice, `Thêm Concept Chụp: ${conceptId === 'custom' ? 'Tự chọn' : conceptId} (Phát sinh)`);
            }
        }
    };

    const getSuggestionsForConcept = (conceptId: string) => {
        if (!conceptId || conceptId === 'custom') return null;
        const album = galleryAlbums.find(a => a.id === conceptId);
        if (!album) return null;
        const conceptShoot = conceptShoots.find(shoot => shoot.concepts.some(c => c.conceptName.toLowerCase().trim() === album.name.toLowerCase().trim()));
        if (conceptShoot) {
            const shootConcept = conceptShoot.concepts.find(c => c.conceptName.toLowerCase().trim() === album.name.toLowerCase().trim());
            const suggestions: string[] = [];
            if (shootConcept?.costumes) shootConcept.costumes.forEach(c => suggestions.push(c.name));
            if (shootConcept?.costumesByModel) (Object.values(shootConcept.costumesByModel) as SelectedItemCostume[][]).forEach(list => list.forEach(c => suggestions.push(c.name)));
            if (suggestions.length > 0) return [...new Set(suggestions)].join(', ');
        }
        return null;
    };

    const getAllSelectedVariantIds = (currentConceptIndex: number, currentMemberId: string): string[] => {
        const selectedIds: string[] = [];
        localInfo.concepts.forEach((concept, cIdx) => {
            if (concept.costumes) {
                Object.keys(concept.costumes).forEach(memId => {
                    if (cIdx === currentConceptIndex && memId === currentMemberId) return;
                    const selection = concept.costumes[memId];
                    if (selection.items) {
                        selection.items.forEach(item => { if (item.variantId) selectedIds.push(item.variantId); });
                    }
                });
            }
        });
        return selectedIds;
    };

    const blockedVariantIds = useMemo(() => {
        if (!costumeModalState.isOpen) return [];
        return getAllSelectedVariantIds(costumeModalState.conceptIndex, costumeModalState.memberId);
    }, [costumeModalState.isOpen, localInfo.concepts]);


    const makeupLayoutOptions = [
        { value: 'customer_choice', label: 'Theo ý khách hàng' },
        ...relevantMakeupLayouts.map(layout => ({ value: layout.id, label: layout.conceptCode ? `${layout.name} - ${layout.conceptCode}` : layout.name }))
    ];

    const smartSelectClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-700";
    const inputClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-700";

    // --- PERMISSION LOGIC ---
    // Photo/Makeup teams CANNOT edit dates, only time/location/km if assigned
    // BUT Directors (Giám Đốc/Phó giám đốc) have FULL access regardless of team
    const isPhotoOrMakeupWithoutDirectorRights = (user?.team === 'Photo' || user?.team === 'Makeup') && !isDirector;

    // Check if current user is assigned to this shoot
    const currentUserId = user?.id;
    const assignedPhotoId = localInfo.personnel?.Photo;
    const assignedMakeupId = localInfo.personnel?.Makeup;
    const isAssignedToThisShoot = currentUserId && (
        currentUserId === assignedPhotoId ||
        currentUserId === assignedMakeupId
    );

    // Date editing: NOT allowed for Photo/Makeup teams, EXCEPT Directors
    const canEditDate = isDirector || ((canEditCostumes || canEditPhoto) && !isPhotoOrMakeupWithoutDirectorRights);

    // Time/Location/Km editing: Allowed for Photo/Makeup if they are assigned, Directors always allowed
    const canEditTimeAndLocation = isDirector || canEditPhoto || (isPhotoOrMakeupWithoutDirectorRights && isAssignedToThisShoot);

    // --- QUICK DATE SUGGESTION HANDLER ---
    const handleQuickDateSet = (date: string) => {
        handleFieldChange('date', date);
    };

    // --- TIME VALIDATION HELPER ---
    const checkTimeConstraint = (date: string | undefined, endTime: string | undefined): { allowed: boolean, message?: string } => {
        if (!date) return { allowed: false, message: 'Chưa chốt ngày' };

        const now = new Date();
        const targetDate = new Date(date);

        // Normalize to midnight for date comparison
        const todayZero = new Date(now); todayZero.setHours(0, 0, 0, 0);
        const targetZero = new Date(targetDate); targetZero.setHours(0, 0, 0, 0);

        // 1. Future Date
        if (targetZero > todayZero) {
            return { allowed: false, message: `Chưa đến ngày ${new Date(date).toLocaleDateString('vi-VN')}` };
        }

        // 2. Today Check
        if (targetZero.getTime() === todayZero.getTime()) {
            // If no end time, assume allow or block? Block safer if exact time matters
            if (!endTime) return { allowed: true };

            const [endH, endM] = endTime.split(':').map(Number);
            const targetEndTime = new Date(now);
            targetEndTime.setHours(endH, endM, 0, 0);

            // Allow confirmation 30 mins before end time (buffer for wrap up)
            // e.g. End 11:30, allow from 11:00
            const allowedTime = new Date(targetEndTime.getTime() - 30 * 60000);

            if (now < allowedTime) {
                return {
                    allowed: false,
                    message: `Mở lúc ${allowedTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
                };
            }
        }

        return { allowed: true };
    };

    // --- RENDER COMPLETION BOX WITH MULTI-MAKEUP SUPPORT ---
    const renderPersonnelCompletion = () => {

        // 1. Collect all involved staff with details
        const involvedStaff: { team: 'Photo' | 'Makeup' | 'Lễ Tân', staffId: number, description: string, roles: string[] }[] = [];

        // Photo - Tính số concept
        if (localInfo.personnel.Photo) {
            const totalConcepts = localInfo.concepts.length || 0;
            const description = `Chụp chính (${totalConcepts} Concept)`;
            involvedStaff.push({ team: 'Photo', staffId: localInfo.personnel.Photo, description, roles: [] });
        }

        // Reception
        if (localInfo.personnel['Lễ Tân']) {
            involvedStaff.push({ team: 'Lễ Tân', staffId: localInfo.personnel['Lễ Tân'], description: 'Hỗ trợ & Trang phục', roles: [] });
        }

        // Makeup - Logic: Scan all concepts to find unique staff AND roles
        // Key: staffId -> Value: { memberId -> count }
        const makeupWorkload: Record<number, Record<string, number>> = {};

        // Helper to count concepts per member per staff
        const addWorkload = (staffId: number, memberId: string) => {
            if (!makeupWorkload[staffId]) makeupWorkload[staffId] = {};
            makeupWorkload[staffId][memberId] = (makeupWorkload[staffId][memberId] || 0) + 1;
        };

        // Scan concepts
        localInfo.concepts.forEach((concept) => {
            if (concept.makeupAssignments) {
                Object.entries(concept.makeupAssignments).forEach(([memberId, assign]: [string, any]) => {
                    if (assign.enabled && assign.staffId) {
                        addWorkload(Number(assign.staffId), memberId);
                    }
                });
            }
        });

        // Fallback for old data or direct assignment if no concept details
        if (localInfo.personnel.Makeup && Object.keys(makeupWorkload).length === 0) {
            // Assume 1 concept for main char if no details
            involvedStaff.push({ team: 'Makeup', staffId: localInfo.personnel.Makeup, description: 'Makeup chính', roles: [] });
        } else {
            // Process workload map
            Object.keys(makeupWorkload).forEach(staffIdStr => {
                const id = Number(staffIdStr);
                const memberWorkloads = makeupWorkload[id];

                const roleDescriptions: string[] = [];

                Object.entries(memberWorkloads).forEach(([memberId, count]) => {
                    const memberName = members.find(m => m.id === memberId)?.name || 'Khách';
                    roleDescriptions.push(`${memberName} (${count} Concept)`);
                });

                involvedStaff.push({
                    team: 'Makeup',
                    staffId: id,
                    description: roleDescriptions.join(', '),
                    roles: roleDescriptions
                });
            });
        }

        // Check Time Constraint for the whole Shoot
        // We use the calculatedEndTime here, which defaults to endTime if available, or calculates from start + duration
        const calculatedEnd = localInfo.endTime || '12:00'; // Fallback if empty, though useEffect should set it
        const { allowed: isTimeAllowed, message: timeMsg } = checkTimeConstraint(localInfo.date, calculatedEnd);

        // 2. Render List
        return (
            <div className="mt-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm" data-focus-id="shootDayInfo.completionStatus">
                <h6 className="font-bold text-gray-700 dark:text-gray-300 text-xs uppercase mb-3 flex items-center gap-2">
                    <CheckBadgeIcon className="h-4 w-4 text-green-600" /> XÁC NHẬN HOÀN THÀNH (TÍNH LƯƠNG)
                </h6>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {involvedStaff.map((p, idx) => {
                        const staff = staffList.find(s => s.id === p.staffId);
                        if (!staff) return null;

                        const isAssigned = user?.id === p.staffId;
                        const canConfirm = isDirector || isAssigned;

                        const teamKeyForStatus = p.team === 'Lễ Tân' ? 'Reception' : p.team;
                        const statusKey = `${teamKeyForStatus.toLowerCase()}_${p.staffId}`; // This will now correctly be 'reception_...'
                        // Also check legacy/global status for backward compatibility
                        const isDone = localInfo.completionStatus?.detailStatus?.[statusKey] || (localInfo.completionStatus?.[teamKeyForStatus] && !localInfo.completionStatus.detailStatus && p.team !== 'Makeup');

                        // Get completion info
                        const completedTime = localInfo.completionStatus?.completedAt?.[teamKeyForStatus];
                        const completedBy = localInfo.completionStatus?.completedBy?.[teamKeyForStatus];

                        // Apply Restriction
                        // Director can always override
                        const isDisabled = !canConfirm || (!isDone && !isTimeAllowed && !isDirector);

                        return (
                            <div key={`${p.team}-${p.staffId}-${idx}`} className={`p-3 rounded border flex flex-col justify-between ${isDone ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
                                <div className="w-full">
                                    <div className="flex items-center gap-2 mb-1">
                                        <p className="text-xs text-gray-500 uppercase font-bold">{p.team}</p>
                                        <p className="text-sm font-bold text-app-primary">{staff.name}</p>
                                    </div>
                                    <div className="text-[11px] bg-gray-100 dark:bg-gray-700 px-2 py-1.5 rounded text-gray-700 dark:text-gray-300 font-medium whitespace-normal text-left leading-relaxed">
                                        {p.description}
                                    </div>
                                </div>
                                <div className="mt-3 flex justify-end w-full">
                                    {isDone ? (
                                        <div className="text-right w-full">
                                            <span className="text-xs font-bold text-green-600 bg-white px-2 py-1 rounded border border-green-200 shadow-sm flex items-center gap-1 justify-end w-fit ml-auto">
                                                <CheckBadgeIcon className="h-3 w-3" /> Xong
                                            </span>
                                            {completedTime && (
                                                <div className="mt-2 flex flex-col items-end">
                                                    <span className="text-[10px] font-bold text-gray-600 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                                                        {new Date(completedTime).toLocaleString('vi-VN', {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                            day: '2-digit',
                                                            month: '2-digit',
                                                            year: 'numeric'
                                                        })}
                                                    </span>
                                                    {completedBy && (
                                                        <span className="text-[10px] text-gray-500 mt-1">
                                                            bởi: <span className="font-bold text-blue-600">{completedBy}</span>
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-end gap-1">
                                            <button
                                                type="button" // Ensure type button to prevent form submission
                                                onClick={() => onConfirmCompletion && onConfirmCompletion(p.team === 'Lễ Tân' ? 'Reception' : p.team, p.staffId)}
                                                disabled={isDisabled}
                                                className={`text-xs px-3 py-1.5 rounded shadow-sm font-bold transition-all ml-auto ${isDisabled
                                                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                                    : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95'
                                                    }`}
                                            >
                                                Xác nhận
                                            </button>
                                            {!isTimeAllowed && !isDone && !isDirector && (
                                                <span className="text-[9px] text-red-500 flex items-center gap-1">
                                                    <ClockIcon className="h-3 w-3" /> {timeMsg}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div ref={containerRef} className="mt-4 p-4 rounded-lg bg-teal-50 dark:bg-teal-900/20">
            {previewAlbum && (
                <AlbumQuickViewModal isOpen={!!previewAlbum} onClose={() => setPreviewAlbum(null)} album={previewAlbum} />
            )}

            <AddConceptModal
                isOpen={isAddConceptModalOpen}
                onClose={() => setIsAddConceptModalOpen(false)}
                onSave={handleAddNewConcept}
                conceptOptions={conceptOptions}
            />

            {/* CONCEPT PICKER MODAL */}
            {pickerState.isOpen && (
                <ConceptPickerModal
                    isOpen={pickerState.isOpen}
                    onClose={() => setPickerState({ isOpen: false, conceptIndex: -1 })}
                    albums={availableConcepts}
                    category={relevantGroup}
                    onSelect={handlePickerSelect}
                />
            )}

            {costumeModalState.isOpen && (
                <CostumeSelectionModal
                    isOpen={costumeModalState.isOpen}
                    onClose={() => setCostumeModalState(prev => ({ ...prev, isOpen: false }))}
                    onSave={handleSaveCostumes}
                    alreadySelected={localInfo.concepts[costumeModalState.conceptIndex]?.costumes[costumeModalState.memberId]?.items || []}
                    selectionMode="multi-quantity"
                    usageContext={costumeModalState.usageContext}
                    blockedVariantIds={blockedVariantIds}
                    mode="selection"
                />
            )}
            <h5 className="font-semibold text-app-primary mb-3">Thông tin ngày chụp</h5>
            <div className="space-y-4 p-4 bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700">
                <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 pb-2">Thời gian & Phụ trách chung</h6>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="text-xs font-medium text-gray-500">Ngày chụp</label>
                        <input data-focus-id="shootDayInfo.date" type="date" value={localInfo.date || ''} onChange={e => handleFieldChange('date', e.target.value)} className={inputClass} disabled={!canEditDate} />
                        {/* QUICK DATE SUGGESTION */}
                        {canEditDate && !localInfo.date && studioWeddingDetails && (
                            <div className="flex flex-wrap gap-2 mt-2">
                                {studioWeddingDetails.engagementDay?.date && (
                                    <button
                                        type="button"
                                        onClick={() => handleQuickDateSet(studioWeddingDetails.engagementDay.date!)}
                                        className="text-[10px] bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-100 hover:bg-blue-100 font-medium flex items-center gap-1"
                                    >
                                        <CalendarDaysIcon className="h-3 w-3" />
                                        Lấy ngày Ăn hỏi
                                    </button>
                                )}
                                {studioWeddingDetails.weddingDay?.date && (
                                    <button
                                        type="button"
                                        onClick={() => handleQuickDateSet(studioWeddingDetails.weddingDay.date!)}
                                        className="text-[10px] bg-purple-50 text-purple-600 px-2 py-1 rounded border border-purple-100 hover:bg-purple-100 font-medium flex items-center gap-1"
                                    >
                                        <CalendarDaysIcon className="h-3 w-3" />
                                        Lấy ngày Cưới
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500">Giờ bắt đầu</label>
                        {!canEditTimeAndLocation ? (
                            <input type="time" value={localInfo.startTime || ''} className={inputClass} disabled />
                        ) : (
                            <TimeInput value={localInfo.startTime} onChange={val => handleFieldChange('startTime', val)} focusId="shootDayInfo.startTime" />
                        )}
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500">Giờ kết thúc (dự kiến)</label>
                        <input type="text" value={localInfo.endTime || '--:--'} className="block w-full text-sm p-2 border rounded-md bg-gray-200 dark:bg-gray-700 cursor-not-allowed border-app" readOnly />
                    </div>
                </div>

                {/* NEW: LOCATION SELECTION */}
                <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-medium text-gray-500 block mb-1">Địa điểm chụp</label>
                        <div className="flex items-center space-x-6">
                            <label className="flex items-center space-x-2 cursor-pointer bg-white dark:bg-gray-800 px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:border-blue-400 transition-colors">
                                <input type="radio" checked={localInfo.locationType !== 'other'} onChange={() => handleFieldChange('locationType', 'studio')} disabled={!canEditTimeAndLocation} className="text-blue-600 focus:ring-blue-500 h-4 w-4" />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Tại Studio</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer bg-white dark:bg-gray-800 px-3 py-2 rounded border border-gray-200 dark:border-gray-700 hover:border-blue-400 transition-colors">
                                <input type="radio" checked={localInfo.locationType === 'other'} onChange={() => handleFieldChange('locationType', 'other')} disabled={!canEditTimeAndLocation} className="text-blue-600 focus:ring-blue-500 h-4 w-4" />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Địa điểm khác</span>
                            </label>
                        </div>
                    </div>
                    {localInfo.locationType === 'other' && (
                        <div className="animate-fade-in">
                            <label className="text-xs font-medium text-gray-500 block mb-1">Chi tiết địa điểm <span className="text-red-500">*</span></label>
                            <input
                                type="text"
                                value={localInfo.otherLocationAddress || ''}
                                onChange={e => handleFieldChange('otherLocationAddress', e.target.value)}
                                className={inputClass}
                                placeholder="Nhập tên phim trường, địa chỉ..."
                                disabled={!canEditTimeAndLocation}
                            />
                        </div>
                    )}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                    {pkg.involvedTeams.filter(t => t !== 'Makeup' && t !== 'Sale').map(team => {
                        // Permissions logic: Reception should be editable by Receptionist
                        const canAssignThisTeam = (team === 'Photo' && canAssignPhoto) || (team === 'Lễ Tân' && canEditCostumes);

                        return (
                            <div key={team}>
                                <label className="text-xs font-medium text-gray-500">Phụ trách {team}</label>
                                <div data-focus-id={`shootDayInfo.personnel.${team}`}>
                                    <SmartSearchSelect
                                        value={String(localInfo.personnel[team as keyof typeof localInfo.personnel] || '')}
                                        onChange={(staffId) => handlePersonnelChange(team as Team, staffId)}
                                        options={staffList.filter(s => s.team === team || (s.secondaryTeams || []).includes(team)).map(staff => ({ value: String(staff.id), label: staff.name }))}
                                        placeholder="-- Chọn NV --"
                                        className={smartSelectClass}
                                        disabled={!canAssignThisTeam}
                                        allowClear={true}
                                    />
                                    {localInfo.personnel[team as keyof typeof localInfo.personnel] && (
                                        <StaffConflictAlert staffId={localInfo.personnel[team as keyof typeof localInfo.personnel]} date={localInfo.date} excludeContractId={contractId} />
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>

                <div className="space-y-6 pt-4 border-t border-app">
                    <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-2 mb-4">
                        <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400">Thông tin chi tiết từng Concept ({localInfo.concepts.length} concept)</h6>
                        {(canEditPhoto || isDirector) && (
                            <button
                                type="button"
                                onClick={() => setIsAddConceptModalOpen(true)}
                                className="flex items-center gap-1 text-xs font-bold text-white bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded-md shadow-sm transition-colors"
                            >
                                <PlusIcon className="h-3 w-3" /> Thêm Concept
                            </button>
                        )}
                    </div>

                    {localInfo.concepts.map((concept, index) => {
                        const suggestions = getSuggestionsForConcept(concept.conceptId);
                        const selectedAlbum = galleryAlbums.find(a => a.id === concept.conceptId);

                        return (
                            <div key={index} className={`p-4 rounded-md border border-gray-200 dark:border-gray-700 ${concept.isFree ? 'bg-orange-50/50 dark:bg-orange-900/10' : 'bg-gray-50/50 dark:bg-gray-800/20'}`}>
                                <div className="flex justify-between items-center mb-3">
                                    <h6 className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                        Concept {index + 1}
                                        {concept.isFree && (
                                            <span className="text-[10px] bg-orange-200 text-orange-800 px-2 py-0.5 rounded-full font-bold uppercase border border-orange-300">Miễn phí (Không tính lương)</span>
                                        )}
                                    </h6>
                                    <span className="text-xs font-normal text-gray-400 bg-white dark:bg-gray-800 px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700">Mặc định: Lấy từ Phòng trưng bày</span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs font-medium text-gray-500 mb-1 flex justify-between items-center">
                                            Tên Concept
                                            {selectedAlbum && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewAlbum(selectedAlbum)}
                                                    className="text-[var(--color-accent-600)] hover:text-[var(--color-accent-800)] flex items-center gap-1 cursor-pointer transition-colors ml-2 bg-white px-2 py-0.5 rounded border border-blue-100"
                                                    title="Xem ảnh Album"
                                                >
                                                    <EyeIcon className="h-3 w-3" />
                                                    <span className="text-[10px] font-bold uppercase underline">Xem ảnh</span>
                                                </button>
                                            )}
                                        </label>
                                        <div className="flex gap-2">
                                            <div className="flex-grow" data-focus-id={`shootDayInfo.concepts.${index}.conceptId`}>
                                                <SmartSearchSelect
                                                    value={concept.conceptId}
                                                    onChange={(val) => handleConceptChange(index, 'conceptId', val)}
                                                    options={conceptOptions}
                                                    placeholder="Nhập tên hoặc mã số..."
                                                    className={smartSelectClass}
                                                    disabled={!canEditPhoto}
                                                />
                                            </div>
                                            {canEditPhoto && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPickerState({ isOpen: true, conceptIndex: index })}
                                                    className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white px-3 rounded-md text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1"
                                                    title="Chọn từ thư viện hình ảnh"
                                                >
                                                    <PhotoIcon className="h-4 w-4" />
                                                    <span>Chọn mẫu</span>
                                                </button>
                                            )}
                                        </div>

                                        {suggestions && (
                                            <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded text-xs text-blue-700 dark:text-blue-300 flex items-start gap-2">
                                                <LightBulbIcon className="h-4 w-4 shrink-0 mt-0.5" />
                                                <div><span className="font-bold">Gợi ý từ mẫu:</span> {suggestions}</div>
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        {concept.conceptId === 'custom' && (
                                            <div className="mb-2">
                                                <label className="text-xs font-medium text-gray-500 mb-1 block">Chi tiết ý tưởng</label>
                                                <textarea data-focus-id={`shootDayInfo.concepts.${index}.customConceptDescription`} value={concept.customConceptDescription || ''} onChange={e => handleConceptChange(index, 'customConceptDescription', e.target.value)} placeholder="Mô tả chi tiết concept yêu cầu..." rows={2} className={inputClass} disabled={!canEditPhoto} />
                                            </div>
                                        )}
                                        <div>
                                            <label className="text-xs font-medium text-gray-500 mb-1 flex items-center gap-1"><DocumentTextIcon className="h-3 w-3" /> Ghi chú cho Ekip (Phát sinh)</label>
                                            <textarea value={concept.notes || ''} onChange={e => handleConceptChange(index, 'notes', e.target.value)} placeholder="Ghi chú thêm cho các bộ phận..." rows={2} className={inputClass} />
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 pt-4 border-t border-dashed border-gray-300 dark:border-gray-600">
                                    <h6 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">Trang phục & Makeup cho từng thành viên</h6>
                                    <div className="space-y-3 mt-2">
                                        {members.map((member, memberIdx) => {
                                            const isEligibleForMakeup = isFemaleMember(member, pkg.category, memberInfo);
                                            const makeupInfo = concept.makeupAssignments?.[member.id];
                                            const costumeInfo = concept.costumes[member.id];
                                            const isBrideOrGroom = member.id === 'bride' || member.id === 'groom';

                                            // Color class based on index
                                            const color = MEMBER_COLORS[memberIdx % MEMBER_COLORS.length];

                                            return (
                                                <div key={member.id} className={`p-3 rounded-md border shadow-sm ${color.bg} ${color.border}`}>
                                                    <p className={`font-bold text-sm mb-2 ${color.header} flex items-center gap-2`}>
                                                        <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-xs border border-current">{memberIdx + 1}</span>
                                                        {member.name}
                                                    </p>

                                                    {/* CHECK IF ELIGIBLE OR SPECIFIC ROLES ARE ENABLED */}
                                                    {isEligibleForMakeup && defaultMakeupPackages.includes(pkg.category) ? (
                                                        <div className="space-y-2">
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                                                                <div>
                                                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wider">TRANG PHỤC</label>
                                                                    <div className="flex items-center space-x-4 mt-1" data-focus-id={`shootDayInfo.concepts.${index}.costumes.${member.id}`}>
                                                                        <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`costume_${index}_${member.id}`} checked={isBrideOrGroom ? costumeInfo?.type === 'self' : (costumeInfo?.type === 'self' || !costumeInfo?.type)} onChange={() => handleCostumeChange(index, member.id, { type: 'self' })} className="h-4 w-4 border-gray-400 dark:border-gray-500 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={!canEditCostumes} /><span>Tự chuẩn bị</span></label>
                                                                        <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`costume_${index}_${member.id}`} checked={costumeInfo?.type === 'studio'} onChange={() => handleCostumeChange(index, member.id, { type: 'studio', items: [] })} className="h-4 w-4 border-gray-400 dark:border-gray-500 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={!canEditCostumes} /><span>Dùng đồ Studio</span></label>
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wider">MAKEUP</label>
                                                                    <div className="mt-1">
                                                                        <label className="flex items-center space-x-2 cursor-pointer text-sm">
                                                                            <input
                                                                                data-focus-id={`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.enabled`}
                                                                                type="checkbox"
                                                                                checked={!!makeupInfo?.enabled}
                                                                                onChange={(e) => handleMakeupAssignmentChange(index, member.id, 'enabled', e.target.checked)}
                                                                                className="h-4 w-4 rounded border-gray-400 dark:border-gray-500 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]"
                                                                                disabled={!canEditMakeup}
                                                                            />
                                                                            <span>Sử dụng Makeup</span>
                                                                        </label>

                                                                        {makeupInfo?.enabled && (
                                                                            <div className="mt-2 pl-6 space-y-2">
                                                                                <div data-focus-id={`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.staffId`}>
                                                                                    <SmartSearchSelect value={String(makeupInfo.staffId || '')} onChange={(staffId) => handleMakeupAssignmentChange(index, member.id, 'staffId', staffId ? Number(staffId) : undefined)} options={makeupArtists.map(staff => ({ value: String(staff.id), label: staff.name }))} placeholder="-- Chọn NV Makeup --" className={`${smartSelectClass} ${color.inputBg}`} disabled={!canAssignMakeup} allowClear={true} />
                                                                                    {makeupInfo.staffId && <StaffConflictAlert staffId={makeupInfo.staffId} date={localInfo.date} excludeContractId={contractId} />}
                                                                                </div>
                                                                                <div data-focus-id={`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.layoutId`}>
                                                                                    <SmartSearchSelect value={makeupInfo.layoutId || ''} onChange={(layoutId) => handleMakeupAssignmentChange(index, member.id, 'layoutId', layoutId || undefined)} options={makeupLayoutOptions} placeholder="Chọn Layout" className={`${smartSelectClass} ${color.inputBg}`} disabled={!canEditMakeup} />
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            {costumeInfo?.type === 'studio' && (
                                                                <div className="pl-1">
                                                                    {canEditCostumes ? (
                                                                        <button data-focus-id={`shootDayInfo.concepts.${index}.costumes.${member.id}.button`} type="button" onClick={() => setCostumeModalState({ isOpen: true, conceptIndex: index, memberId: member.id, usageContext: { contractId: contractId, startDate: localInfo.date || '', endDate: localInfo.date || '', eventDate: localInfo.date || '', startTime: localInfo.startTime, endTime: localInfo.endTime } })} className="text-xs font-semibold text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] px-3 py-1 rounded-md">Chọn đồ ({costumeInfo?.items?.length || 0})</button>
                                                                    ) : (<span className="text-xs text-gray-500">Đã chọn {costumeInfo?.items?.length || 0} món</span>)}
                                                                    {(costumeInfo?.items?.length > 0) && <div className="text-xs mt-1 text-gray-500 dark:text-gray-400">Đã chọn: {costumeInfo.items.map(i => i.name).join(', ')}</div>}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4">
                                                            <div>
                                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wider">TRANG PHỤC</label>
                                                                <div className="flex items-start flex-col sm:flex-row sm:items-center sm:space-x-4 mt-1" data-focus-id={`shootDayInfo.concepts.${index}.costumes.${member.id}`}>
                                                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`costume_${index}_${member.id}`} checked={isBrideOrGroom ? costumeInfo?.type === 'self' : false} onChange={() => handleCostumeChange(index, member.id, { type: 'self' })} className="h-4 w-4 border-gray-400 dark:border-gray-500 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={!canEditCostumes} /><span>Tự chuẩn bị</span></label>
                                                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`costume_${index}_${member.id}`} checked={costumeInfo?.type === 'studio'} onChange={() => handleCostumeChange(index, member.id, { type: 'studio', items: [] })} className="h-4 w-4 border-gray-400 dark:border-gray-500 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={!canEditCostumes} /><span>Dùng đồ Studio</span></label>
                                                                    {costumeInfo?.type === 'studio' && canEditCostumes && (
                                                                        <button data-focus-id={`shootDayInfo.concepts.${index}.costumes.${member.id}.button`} type="button" onClick={() => setCostumeModalState({ isOpen: true, conceptIndex: index, memberId: member.id, usageContext: { contractId: contractId, startDate: localInfo.date || '', endDate: localInfo.date || '', eventDate: localInfo.date || '', startTime: localInfo.startTime, endTime: localInfo.endTime } })} className="text-xs font-semibold text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] px-3 py-1 rounded-md mt-2 sm:mt-0">Chọn đồ ({costumeInfo?.items?.length || 0})</button>
                                                                    )}
                                                                </div>
                                                                {(costumeInfo?.type === 'studio' && costumeInfo?.items?.length > 0) && <div className="text-xs mt-1 text-gray-500 dark:text-gray-400">Đã chọn: {costumeInfo.items.map(i => i.name).join(', ')}</div>}
                                                            </div>
                                                            {isEligibleForMakeup && (
                                                                <div>
                                                                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 tracking-wider">MAKEUP</label>
                                                                    <div className="mt-1">
                                                                        <label className="flex items-center space-x-2 cursor-pointer text-sm">
                                                                            <input data-focus-id={`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.enabled`} type="checkbox" checked={!!makeupInfo?.enabled} onChange={(e) => handleMakeupAssignmentChange(index, member.id, 'enabled', e.target.checked)} className="h-4 w-4 rounded border-gray-400 dark:border-gray-500 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={!canEditMakeup} />
                                                                            <span>Sử dụng Makeup</span>
                                                                        </label>
                                                                        {makeupInfo?.enabled && (
                                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 pl-6">
                                                                                <div data-focus-id={`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.staffId`}>
                                                                                    <SmartSearchSelect value={String(makeupInfo.staffId || '')} onChange={(staffId) => handleMakeupAssignmentChange(index, member.id, 'staffId', staffId ? Number(staffId) : undefined)} options={makeupArtists.map(staff => ({ value: String(staff.id), label: staff.name }))} placeholder="-- Chọn NV Makeup --" className={`${smartSelectClass} ${color.inputBg}`} disabled={!canAssignMakeup} allowClear={true} />
                                                                                    {makeupInfo.staffId && <StaffConflictAlert staffId={makeupInfo.staffId} date={localInfo.date} excludeContractId={contractId} />}
                                                                                </div>
                                                                                <div data-focus-id={`shootDayInfo.concepts.${index}.makeupAssignments.${member.id}.layoutId`}>
                                                                                    <SmartSearchSelect value={makeupInfo.layoutId || ''} onChange={(layoutId) => handleMakeupAssignmentChange(index, member.id, 'layoutId', layoutId || undefined)} options={makeupLayoutOptions} placeholder="Chọn Layout" className={`${smartSelectClass} ${color.inputBg}`} disabled={!canEditMakeup} />
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Completion Buttons */}
            {!isCreating && renderPersonnelCompletion()}
        </div>
    );
};

export default ShootDayInfoSection;
