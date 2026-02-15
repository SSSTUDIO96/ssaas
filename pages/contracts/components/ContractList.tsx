
import React, { useState, useMemo, useEffect } from 'react';
import { Contract, ComboPackage, StudioEventDayDetails } from '../../../types';
import ContractDetailModal from './ContractDetailModal';
import { ChevronDownIcon, ChevronUpIcon, ChevronLeftIcon } from './shared/Icons';
import { useAuth } from '../../../contexts/AuthContext';
import { extractContractNameSuffix } from '../../../utils/textUtils';

interface ContractListProps {
    contracts: Contract[];
    updateContract: (contract: Contract) => void;
}

// --- Icons ---
const ChevronRightIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
);

// --- Validation Types ---
type ValidationCategory = 'Thông tin chung' | 'Ngày chụp' | 'Ngày tổ chức' | 'Trả sản phẩm';
type ValidationTeam = 'Sale' | 'Lễ Tân' | 'Photo' | 'Makeup' | 'Hậu kỳ';

interface MissingItem {
    category: ValidationCategory;
    team: ValidationTeam;
    label: string;
    subLabel?: string;
    focusField: string;
}

interface ValidationResult {
    status: 'Đầy đủ' | 'Thiếu thông tin';
    items: MissingItem[];
}

// --- Helper to group items ---
const groupValidationItems = (items: MissingItem[]) => {
    const grouped: Record<string, Record<string, MissingItem[]>> = {};

    items.forEach(item => {
        if (!grouped[item.category]) {
            grouped[item.category] = {};
        }
        if (!grouped[item.category][item.team]) {
            grouped[item.category][item.team] = [];
        }
        grouped[item.category][item.team].push(item);
    });

    return grouped;
};

const getContractValidationDetails = (contract: Contract): ValidationResult => {
    const items: MissingItem[] = [];

    // 1. Check Customer Info (General - Lễ Tân/Sale)
    if (!contract.customerInfo?.phone?.trim()) {
        items.push({ category: 'Thông tin chung', team: 'Lễ Tân', label: 'SĐT khách hàng', focusField: 'customerInfo.phone' });
    }

    // 2. Check Combo Package Items
    (contract.items || []).forEach(item => {
        if (item.type === 'Gói Combo') {
            const pkg = item.item as ComboPackage;

            // --- A. SHOOT DAY INFO ---
            if (item.shootDayInfo) {
                if (!item.shootDayInfo.date) {
                    items.push({ category: 'Ngày chụp', team: 'Lễ Tân', label: 'Chưa chốt ngày chụp', focusField: 'shootDayInfo.date' });
                } else {
                    // If date exists, check details
                    if (!item.shootDayInfo.startTime) {
                        items.push({ category: 'Ngày chụp', team: 'Photo', label: 'Chưa có giờ chụp', focusField: 'shootDayInfo.startTime' });
                    }

                    // Check personnel
                    if (!item.shootDayInfo.personnel.Photo) {
                        items.push({ category: 'Ngày chụp', team: 'Photo', label: 'Chưa xếp lịch Photo', focusField: 'shootDayInfo.personnel.Photo' });
                    }
                    if (!item.shootDayInfo.personnel.Makeup) {
                        items.push({ category: 'Ngày chụp', team: 'Makeup', label: 'Chưa xếp lịch Makeup', focusField: 'shootDayInfo.concepts' });
                    }

                    // Check concepts
                    const totalConcepts = pkg.shootInfo.concepts || 1;
                    if (item.shootDayInfo.concepts.length < totalConcepts || item.shootDayInfo.concepts.some(c => !c.conceptId)) {
                        items.push({ category: 'Ngày chụp', team: 'Lễ Tân', label: 'Chưa chọn đủ Concept', focusField: 'shootDayInfo.concepts.0.conceptId' });
                    }
                }
            }

            // --- B. PRODUCT HANDOVER (NEW) ---
            if (item.productHandoverInfo) {
                const handover = item.productHandoverInfo;

                // Check Edited Photos
                if (!handover.editedPhotoInfo.returnDate) {
                    items.push({ category: 'Trả sản phẩm', team: 'Lễ Tân', label: 'Ngày trả file sửa', focusField: 'productHandoverInfo.editedPhotoInfo.returnDate' });
                }

                // Check Printed Products (Included or Added)
                const hasPrintedProducts = (pkg.productInfo?.includedPrints?.length || 0) > 0 || (handover.printedProductInfo?.addedProducts?.length || 0) > 0;
                if (hasPrintedProducts && !handover.printedProductInfo.returnDate) {
                    items.push({ category: 'Trả sản phẩm', team: 'Lễ Tân', label: 'Ngày trả ảnh in', focusField: 'productHandoverInfo.printedProductInfo.returnDate' });
                }

                if (!handover.assignedStaffId) {
                    items.push({ category: 'Trả sản phẩm', team: 'Hậu kỳ', label: 'Chưa phân công Hậu kỳ', focusField: 'productHandoverInfo.assignedStaffId' });
                }
            }

            // --- C. EVENT DAYS ---
            if (item.studioWeddingDetails) {
                const { engagementDay, weddingDay } = item.studioWeddingDetails;

                // Helper to check a specific day
                const checkEventDay = (
                    dayDetails: StudioEventDayDetails,
                    pkgDetails: any,
                    dayName: string,
                    dayKey: 'engagementDay' | 'weddingDay'
                ) => {
                    // Only check if the day is actually included in the package or being used
                    const hasPkgServices = pkgDetails && (
                        pkgDetails.makeupSessions > 0 ||
                        pkgDetails.photography ||
                        (pkgDetails as any).brideAoDai > 0 ||
                        (pkgDetails as any).brideDress > 0
                    );

                    // Add "Ngày" prefix
                    const dayLabel = `Ngày ${dayName}`;

                    if (!hasPkgServices) return;

                    if (!dayDetails.date) {
                        items.push({ category: 'Ngày tổ chức', team: 'Lễ Tân', label: `Chưa chốt ngày`, subLabel: dayLabel, focusField: `${dayKey}.date` });
                    } else {
                        // 1. Makeup
                        if (dayDetails.makeup.useService) {
                            if (!dayDetails.makeup.staffId) {
                                items.push({ category: 'Ngày tổ chức', team: 'Makeup', label: `Chưa xếp lịch Makeup`, subLabel: dayLabel, focusField: `${dayKey}.makeup.staffId` });
                            }
                            if (!dayDetails.makeup.startTime) {
                                items.push({ category: 'Ngày tổ chức', team: 'Makeup', label: `Chưa có giờ Makeup`, subLabel: dayLabel, focusField: `${dayKey}.makeup.startTime` });
                            }
                            // Check location detail if home
                            if (dayDetails.makeup.locationType === 'other' && !dayDetails.makeup.otherLocationAddress) {
                                items.push({ category: 'Ngày tổ chức', team: 'Makeup', label: `Chưa nhập địa chỉ Makeup`, subLabel: dayLabel, focusField: `${dayKey}.makeup.otherLocationAddress` });
                            }
                        }

                        // 2. Photography
                        if (dayDetails.photography.useService) {
                            if (!dayDetails.photography.staffId) {
                                items.push({ category: 'Ngày tổ chức', team: 'Photo', label: `Chưa xếp lịch Chụp`, subLabel: dayLabel, focusField: `${dayKey}.photography.staffId` });
                            }
                            if (!dayDetails.photography.startTime) {
                                items.push({ category: 'Ngày tổ chức', team: 'Photo', label: `Chưa có giờ chụp`, subLabel: dayLabel, focusField: `${dayKey}.photography.startTime` });
                            }
                        }

                        // 3. Reception Staff for Day
                        if (!dayDetails.receptionStaffId) {
                            items.push({ category: 'Ngày tổ chức', team: 'Lễ Tân', label: `Chưa xếp Lễ tân phụ trách`, subLabel: dayLabel, focusField: `${dayKey}.receptionStaffId` });
                        }

                        // 4. Costumes (Lễ Tân)
                        if (pkgDetails) {
                            // Bride
                            const brideQtyNeeded = (pkgDetails as any).brideAoDai || (pkgDetails as any).brideDress || 0;
                            const brideSelected = dayDetails.costumes.bride?.items?.length || 0;
                            if (brideQtyNeeded > 0 && brideSelected === 0) {
                                const type = dayName === 'Ăn hỏi' ? 'Áo dài' : 'Váy cưới';
                                items.push({ category: 'Ngày tổ chức', team: 'Lễ Tân', label: `Chưa chọn ${type} Cô dâu`, subLabel: dayLabel, focusField: `${dayKey}.costumes.bride.button` });
                            }

                            // Groom
                            const groomQtyNeeded = (pkgDetails as any).groomAoDai || (pkgDetails as any).groomSuit || 0;
                            const groomSelected = dayDetails.costumes.groom?.items?.length || 0;
                            if (groomQtyNeeded > 0 && groomSelected === 0) {
                                const type = dayName === 'Ăn hỏi' ? 'Áo dài' : 'Vest';
                                items.push({ category: 'Ngày tổ chức', team: 'Lễ Tân', label: `Chưa chọn ${type} Chú rể`, subLabel: dayLabel, focusField: `${dayKey}.costumes.groom.button` });
                            }
                        }
                    }
                };

                checkEventDay(engagementDay, pkg.eventDays?.engagement, 'Ăn hỏi', 'engagementDay');
                checkEventDay(weddingDay, pkg.eventDays?.wedding, 'Cưới', 'weddingDay');
            }
        }
    });

    return {
        status: items.length === 0 ? 'Đầy đủ' : 'Thiếu thông tin',
        items: items
    };
};

// Helper to get Vietnam Today as YYYY-MM-DD string
const getTodayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

const getDetailedTimelineStatus = (contract: Contract) => {
    // 0. Handle Cancelled Contracts
    if (contract.status === 'Đã hủy') {
        const cancelDate = contract.cancellationInfo?.cancelledDate
            ? new Date(contract.cancellationInfo.cancelledDate).toLocaleDateString('vi-VN')
            : '';
        return {
            statusLabel: 'Đã hủy',
            dateLabel: cancelDate,
            events: [],
            colorClass: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-200 dark:border-red-800 font-medium',
            isFinished: true
        };
    }

    // 1. Handle Finished Contracts
    if (contract.status === 'Hoàn thành') {
        return {
            statusLabel: 'Hoàn thành',
            dateLabel: contract.feedback?.date ? new Date(contract.feedback.date).toLocaleDateString('vi-VN') : '',
            events: [],
            colorClass: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-200 dark:border-green-800 font-bold',
            isFinished: true
        };
    }

    // 2. Handle Active Contracts
    const eventsByDate: Record<string, string[]> = {};
    const addEvent = (dateStr: string | undefined, description: string) => {
        if (!dateStr) return;
        if (!eventsByDate[dateStr]) eventsByDate[dateStr] = [];
        if (!eventsByDate[dateStr].includes(description)) {
            eventsByDate[dateStr].push(description);
        }
    };

    (contract.items || []).forEach(item => {
        if (item.type === 'Gói Combo') {
            const pkg = item.item as ComboPackage;
            // Shoot
            if (item.shootDayInfo?.date) {
                addEvent(item.shootDayInfo.date, `Chụp ${pkg.category}`);
            }
            // Handover
            if (item.productHandoverInfo) {
                const { editedPhotoInfo, printedProductInfo } = item.productHandoverInfo;
                if (editedPhotoInfo.returnDate) addEvent(editedPhotoInfo.returnDate, 'Trả File ảnh sửa');
                if (printedProductInfo.returnDate) addEvent(printedProductInfo.returnDate, 'Trả sản phẩm in');
            }
            // Events & Costumes
            if (item.studioWeddingDetails) {
                const { engagementDay, weddingDay } = item.studioWeddingDetails;
                // Engagement Dates
                if (engagementDay.date) {
                    addEvent(engagementDay.date, `Ngày Ăn hỏi`);
                    if (engagementDay.makeup.useService) addEvent(engagementDay.date, `Makeup (Ăn hỏi)`);
                    if (engagementDay.photography.useService) addEvent(engagementDay.date, `Chụp ảnh (Ăn hỏi)`);
                }
                if (engagementDay.pickupDate) addEvent(engagementDay.pickupDate, `Lấy đồ (Ăn hỏi)`);
                if (engagementDay.returnDate) addEvent(engagementDay.returnDate, `Trả đồ (Ăn hỏi)`);

                // Wedding Dates
                if (weddingDay.date) {
                    addEvent(weddingDay.date, `Ngày Cưới`);
                    if (weddingDay.makeup.useService) addEvent(weddingDay.date, `Makeup (Cưới)`);
                    if (weddingDay.photography.useService) addEvent(weddingDay.date, `Chụp ảnh (Cưới)`);
                }
                if (weddingDay.pickupDate) addEvent(weddingDay.pickupDate, `Lấy đồ (Cưới)`);
                if (weddingDay.returnDate) addEvent(weddingDay.returnDate, `Trả đồ (Cưới)`);
            }
        }
    });

    const sortedDates = Object.keys(eventsByDate).sort();
    const todayStr = getTodayStr();

    // Find upcoming dates (including today)
    const upcomingDates = sortedDates.filter(d => d >= todayStr);

    if (upcomingDates.length > 0) {
        const targetDate = upcomingDates[0];
        const isToday = targetDate === todayStr;
        let displayDateLabel = new Date(targetDate).toLocaleDateString('vi-VN');
        let displayEvents = [...eventsByDate[targetDate]];
        let statusLabel = isToday ? 'Hôm nay' : 'Sắp tới';

        const isEventDay = displayEvents.some(e => e.includes('Ngày Ăn hỏi') || e.includes('Ngày Cưới'));

        // Merge Logic for Close Events (within 3 days)
        if (isEventDay && upcomingDates.length > 1) {
            const nextDate = upcomingDates[1];
            const d1 = new Date(targetDate);
            const d2 = new Date(nextDate);
            const diffTime = Math.abs(d2.getTime() - d1.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays <= 3) { // Close enough to be considered a cluster
                const nextEvents = eventsByDate[nextDate];
                const isNextAlsoEvent = nextEvents.some(e => e.includes('Ngày Ăn hỏi') || e.includes('Ngày Cưới'));

                if (isNextAlsoEvent) {
                    displayDateLabel = `${new Date(targetDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} - ${new Date(nextDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}`;
                    displayEvents = [...displayEvents, ...nextEvents];
                    if (!isToday) statusLabel = 'Ngày tổ chức';
                }
            } else {
                // Single event day far apart, but still a major event
                if (!isToday) statusLabel = 'Ngày tổ chức';
            }
        }

        const eventsStr = displayEvents.join(' ').toLowerCase();

        // Default Color: Blue (Photoshoot or General)
        let colorClass = 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-800';

        // Determine color based on event type priority
        if (isToday) {
            colorClass = 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-200 dark:border-orange-800 font-bold';
        } else if (eventsStr.includes('ngày tổ chức') || eventsStr.includes('ngày ăn hỏi') || eventsStr.includes('ngày cưới')) {
            // Major Event: Pink/Purple
            colorClass = 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-900/30 dark:text-fuchsia-200 dark:border-fuchsia-800';
        } else if (eventsStr.includes('lấy đồ') || eventsStr.includes('trả đồ')) {
            // Costume Logistics: Amber/Yellow
            colorClass = 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:border-amber-800';
        } else if (eventsStr.includes('trả file') || eventsStr.includes('sản phẩm')) {
            // Product Handover: Teal
            colorClass = 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-200 dark:border-teal-800';
        }

        return {
            statusLabel,
            dateLabel: displayDateLabel,
            events: displayEvents,
            colorClass,
            isFinished: false
        };
    } else if (sortedDates.length > 0) {
        const lastDate = sortedDates[sortedDates.length - 1];
        return {
            statusLabel: 'Kết thúc',
            dateLabel: new Date(lastDate).toLocaleDateString('vi-VN'),
            events: [],
            colorClass: 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700',
            isFinished: true
        };
    }

    return { statusLabel: 'Chưa có lịch', dateLabel: '', events: [], colorClass: 'bg-gray-50 text-gray-400 border-gray-200', isFinished: false };
};


// --- Component for displaying status cell ---
const MissingInfoCell: React.FC<{
    validation: ValidationResult;
    contractId: string;
    isOpen: boolean;
    onToggle: (id: string) => void;
    onClickItem: (contractId: string, focusField: string) => void;
    isNearBottom?: boolean; // NEW PROP
}> = ({ validation, contractId, isOpen, onToggle, onClickItem, isNearBottom }) => {

    if (validation.status === 'Đầy đủ') {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border border-green-200">Đầy đủ</span>;
    }

    const grouped = groupValidationItems(validation.items);
    const categories = Object.keys(grouped);

    const getTeamColor = (team: string) => {
        switch (team) {
            case 'Photo': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-200';
            case 'Makeup': return 'text-pink-600 bg-pink-50 dark:bg-pink-900/20 border-pink-200';
            case 'Lễ Tân': return 'text-orange-600 bg-orange-50 dark:bg-orange-900/20 border-orange-200';
            default: return 'text-gray-600 bg-gray-50';
        }
    };

    return (
        <div className="flex flex-col items-center relative">
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle(contractId);
                }}
                className={`flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-200 border border-red-200 hover:bg-red-100 transition-colors cursor-pointer`}
            >
                <span>Thiếu thông tin</span>
                <span className="bg-red-200 text-red-800 rounded-full w-4 h-4 flex items-center justify-center text-[10px]">{validation.items.length}</span>
                <ChevronDownIcon className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div
                    className={`absolute left-1/2 -translate-x-1/2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-app z-50 p-3 text-left ${isNearBottom ? 'bottom-full mb-2' : 'top-full mt-2'}`}
                    onClick={e => e.stopPropagation()}
                >
                    {categories.map((cat, idx) => (
                        <div key={cat} className={idx > 0 ? "mt-3 pt-3 border-t border-app/50" : ""}>
                            <h6 className="text-xs font-bold uppercase text-gray-500 mb-2">{cat}</h6>
                            <div className="space-y-2">
                                {Object.entries(grouped[cat]).map(([team, items]) => (
                                    <div key={team} className="flex flex-col gap-1">
                                        <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded border w-fit ${getTeamColor(team)}`}>
                                            {team}
                                        </div>
                                        <ul className="list-disc list-inside text-xs text-app-secondary pl-1 space-y-1">
                                            {items.map((item, i) => (
                                                <li key={i}>
                                                    <span
                                                        className="hover:text-blue-600 hover:underline cursor-pointer transition-colors"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onClickItem(contractId, item.focusField);
                                                        }}
                                                        title="Bấm để đi tới mục này"
                                                    >
                                                        {item.label}{item.subLabel ? ` (${item.subLabel})` : ''}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const ContractList: React.FC<ContractListProps> = ({ contracts, updateContract }) => {
    const { user, checkPermission } = useAuth();

    // --- Filters State ---
    const [searchTerm, setSearchTerm] = useState('');

    // Updated: Date Filter Mode
    const [dateFilterMode, setDateFilterMode] = useState<'month' | 'quarter' | 'year' | 'custom'>('month');
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });
    const [selectedYear, setSelectedYear] = useState(() => String(new Date().getFullYear()));
    const [selectedQuarter, setSelectedQuarter] = useState('1');
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');

    const [statusFilter, setStatusFilter] = useState('all');
    const [timelineFilter, setTimelineFilter] = useState('all');
    const [dateFilterType, setDateFilterType] = useState('creationDate'); // Which date field to check?
    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [openMissingInfoId, setOpenMissingInfoId] = useState<string | null>(null);
    const [initialFocusField, setInitialFocusField] = useState<string | null>(null);

    // --- Pagination State ---
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // --- FINANCIAL VISIBILITY LOGIC ---
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isSaleOrReception = user?.team === 'Sale' || user?.team === 'Lễ Tân';
    const showFinancials = isManager || isSaleOrReception;
    // ----------------------------------

    // Close popups when clicking outside
    useEffect(() => {
        const handleClickOutside = () => {
            setOpenMissingInfoId(null);
        };
        document.addEventListener('click', handleClickOutside);
        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, []);

    const handleToggleMissingInfo = (id: string) => {
        setOpenMissingInfoId(prevId => (prevId === id ? null : id));
    };

    const handleOpenContractWithFocus = (contractId: string, focusField: string) => {
        const contract = contracts.find(c => c.id === contractId);
        if (contract) {
            setSelectedContract(contract);
            setInitialFocusField(focusField);
        }
        setOpenMissingInfoId(null); // Close the popup
    };

    useEffect(() => {
        if (selectedContract) {
            const updatedVersion = contracts.find(c => c.id === selectedContract.id);
            if (updatedVersion && JSON.stringify(updatedVersion) !== JSON.stringify(selectedContract)) {
                setSelectedContract(updatedVersion);
            }
        }
    }, [contracts, selectedContract]);

    // --- DEEP LINKING HANDLER (Notifications) ---
    useEffect(() => {
        const handleDeepLink = () => {
            let contractId: string | null = null;
            let focusField: string | null = null;

            // 1. Try Hash (Priority)
            const hash = window.location.hash;
            if (hash) {
                const params = new URLSearchParams(hash.substring(1));
                contractId = params.get('id');
                focusField = params.get('focus');
            }

            // 2. Try Search (Fallback for old links)
            if (!contractId && window.location.search) {
                const params = new URLSearchParams(window.location.search);
                contractId = params.get('id');
                focusField = params.get('focus');
            }

            if (contractId) {
                // Find contract (from FULL list passed via props)
                const contract = contracts.find(c => c.id === contractId);

                if (contract) {
                    // 1. Reset Filters to ensure contract is visible in the list behind modal
                    setSearchTerm(contractId); // Filter specifically to this contract
                    setDateFilterMode('custom'); // Use custom range to bypass default month filter
                    setCustomStartDate('2020-01-01');
                    setCustomEndDate('2030-12-31');
                    setStatusFilter('all');
                    setTimelineFilter('all');

                    // 2. Open Modal & Set Focus
                    setSelectedContract(contract);
                    if (focusField) {
                        setInitialFocusField(focusField.trim());
                    }

                    // 3. Clear hash to consume the action
                    window.history.replaceState(null, '', window.location.pathname + window.location.search);
                }
            }
        };

        if (contracts.length > 0) {
            handleDeepLink();
        }
    }, [contracts]);

    // Reset page on filter change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, dateFilterMode, selectedMonth, selectedYear, selectedQuarter, customStartDate, customEndDate, statusFilter, timelineFilter, dateFilterType]);

    const filteredContracts = useMemo(() => {
        // Calculate Date Range
        let start: Date | null = null;
        let end: Date | null = null;

        if (dateFilterMode === 'month') {
            const [y, m] = selectedMonth.split('-').map(Number);
            start = new Date(y, m - 1, 1);
            end = new Date(y, m, 0); end.setHours(23, 59, 59, 999);
        } else if (dateFilterMode === 'quarter') {
            const y = Number(selectedYear);
            const q = Number(selectedQuarter);
            start = new Date(y, (q - 1) * 3, 1);
            end = new Date(y, q * 3, 0); end.setHours(23, 59, 59, 999);
        } else if (dateFilterMode === 'year') {
            const y = Number(selectedYear);
            start = new Date(y, 0, 1);
            end = new Date(y, 11, 31); end.setHours(23, 59, 59, 999);
        } else if (dateFilterMode === 'custom') {
            if (customStartDate) start = new Date(customStartDate);
            if (customEndDate) {
                end = new Date(customEndDate);
                end.setHours(23, 59, 59, 999);
            }
        }

        const filtered = contracts.filter(contract => {
            // Text Search
            const term = searchTerm.toLowerCase();
            const searchMatch = !term || contract.id.toLowerCase().includes(term) || contract.customerInfo?.name?.toLowerCase().includes(term) || contract.customerInfo?.phone?.includes(term);

            // Date Filter
            let dateMatch = true;
            if (start || end) {
                let targetDateStr: string | undefined;

                switch (dateFilterType) {
                    case 'shootDate':
                        targetDateStr = (contract.items || []).find(i => i.type === 'Gói Combo')?.shootDayInfo?.date;
                        break;
                    case 'engagementDate':
                        targetDateStr = (contract.items || []).find(i => i.type === 'Gói Combo')?.studioWeddingDetails?.engagementDay?.date;
                        break;
                    case 'weddingDate':
                        targetDateStr = (contract.items || []).find(i => i.type === 'Gói Combo')?.studioWeddingDetails?.weddingDay?.date;
                        break;
                    case 'creationDate':
                    default:
                        targetDateStr = contract.creationDate;
                        break;
                }

                if (targetDateStr) {
                    const targetDate = new Date(targetDateStr);
                    if (start && targetDate < start) dateMatch = false;
                    if (end && targetDate > end) dateMatch = false;
                } else {
                    // If filtering by specific event date and it doesn't exist, exclude
                    if (dateFilterType !== 'creationDate') dateMatch = false;
                }
            }

            const validation = getContractValidationDetails(contract);
            const statusMatch = statusFilter === 'all' || validation.status === statusFilter;

            const timeline = getDetailedTimelineStatus(contract);
            const timelineMatch = timelineFilter === 'all'
                || (timelineFilter === 'finished' && timeline.isFinished)
                || (timelineFilter === 'ongoing' && !timeline.isFinished);

            return searchMatch && dateMatch && statusMatch && timelineMatch;
        });

        // Ensure newly created contracts (sorted by creation date descending) appear first
        return filtered.sort((a, b) => new Date(b.creationDate).getTime() - new Date(a.creationDate).getTime());

    }, [contracts, searchTerm, dateFilterMode, selectedMonth, selectedYear, selectedQuarter, customStartDate, customEndDate, statusFilter, dateFilterType, timelineFilter]);

    // --- Pagination ---
    const totalItems = filteredContracts.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const paginatedContracts = filteredContracts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
        }
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setSelectedContract(updatedContract);
    };

    const inputClass = "block w-full rounded-md border-app bg-white dark:bg-gray-800 shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-xs p-2 text-app-primary border border-gray-300 dark:border-gray-600";
    const totalPaid = (contract: Contract) => (contract.paymentHistory || []).reduce((sum, p) => sum + p.amount, 0);

    return (
        <div className="bg-app-card rounded-lg space-y-6 flex flex-col h-full">
            {selectedContract && (
                <ContractDetailModal
                    contract={selectedContract}
                    onClose={() => { setSelectedContract(null); setInitialFocusField(null); }}
                    onUpdateContract={handleUpdateContract}
                    initialFocusField={initialFocusField}
                />
            )}

            {/* Filter Bar */}
            <div className="p-4 border border-app rounded-lg bg-app-card shadow-sm">
                <div className="flex flex-col gap-4">
                    {/* Row 1: Search & Date Type */}
                    <div className="flex flex-wrap gap-4 items-end">
                        <div className="flex-grow md:max-w-sm">
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Tìm kiếm</label>
                            <input type="text" placeholder="Mã HĐ, Tên, SĐT..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClass} />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Lọc theo ngày</label>
                            <select value={dateFilterType} onChange={e => setDateFilterType(e.target.value)} className={inputClass}>
                                <option value="creationDate">Ngày tạo HĐ</option>
                                <option value="shootDate">Ngày Chụp Studio</option>
                                <option value="engagementDate">Ngày Ăn Hỏi</option>
                                <option value="weddingDate">Ngày Cưới</option>
                            </select>
                        </div>

                        {/* Date Range Controls */}
                        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-md border border-gray-300 dark:border-gray-600 p-1">
                            <select value={dateFilterMode} onChange={e => setDateFilterMode(e.target.value as any)} className="bg-transparent border-none text-xs font-bold focus:ring-0 cursor-pointer text-app-primary py-1 pl-2 pr-6">
                                <option value="month">Tháng</option>
                                <option value="quarter">Quý</option>
                                <option value="year">Năm</option>
                                <option value="custom">Tùy chọn</option>
                            </select>
                            <div className="w-px h-6 bg-gray-300 mx-1"></div>

                            {dateFilterMode === 'month' && (
                                <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary" />
                            )}

                            {dateFilterMode === 'quarter' && (
                                <div className="flex gap-1 px-1">
                                    <select value={selectedQuarter} onChange={e => setSelectedQuarter(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                        <option value="1">Quý 1</option>
                                        <option value="2">Quý 2</option>
                                        <option value="3">Quý 3</option>
                                        <option value="4">Quý 4</option>
                                    </select>
                                    <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                </div>
                            )}

                            {dateFilterMode === 'year' && (
                                <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary">
                                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            )}

                            {dateFilterMode === 'custom' && (
                                <div className="flex items-center gap-1 px-1">
                                    <input type="date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary w-24" />
                                    <span className="text-gray-400">-</span>
                                    <input type="date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} className="bg-transparent border-none text-xs p-1 focus:ring-0 text-app-primary w-24" />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Row 2: Status Filters */}
                    <div className="flex flex-wrap gap-4">
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Tình trạng thông tin</label>
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={inputClass}>
                                <option value="all">Tất cả</option>
                                <option value="Đầy đủ">Đầy đủ thông tin</option>
                                <option value="Thiếu thông tin">Thiếu thông tin</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Tiến độ</label>
                            <select value={timelineFilter} onChange={e => setTimelineFilter(e.target.value)} className={inputClass}>
                                <option value="all">Tất cả</option>
                                <option value="ongoing">Sắp tới / Đang chạy</option>
                                <option value="finished">Đã kết thúc</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-visible border border-app rounded-lg flex-grow flex flex-col">
                <div className="overflow-auto flex-grow min-h-[400px] pb-60">
                    <table className="w-full text-sm text-left text-app-secondary">
                        <thead className="text-xs uppercase bg-app-bg/50 sticky top-0 z-10">
                            <tr>
                                <th className="px-4 py-3">Mã HĐ</th>
                                <th className="px-4 py-3">Khách hàng</th>
                                <th className="px-4 py-3">Ngày tạo</th>
                                {showFinancials && <th className="px-4 py-3 text-right">Tổng tiền</th>}
                                {showFinancials && <th className="px-4 py-3 text-right">Còn lại</th>}
                                <th className="px-4 py-3 text-center">Tình trạng thông tin</th>
                                <th className="px-4 py-3 text-center">Trạng thái tiến độ</th>
                                <th className="px-4 py-3 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app">
                            {paginatedContracts.map((contract, index) => {
                                const remaining = contract.finalAmount - totalPaid(contract);
                                const validation = getContractValidationDetails(contract);
                                const timeline = getDetailedTimelineStatus(contract);
                                const suffix = extractContractNameSuffix(contract);

                                return (
                                    <tr key={contract.id} className="hover:bg-app-hover">
                                        <td className="px-4 py-2">
                                            <div className="font-mono font-bold text-app-primary">{contract.id}</div>
                                            {suffix && <div className="text-xs text-gray-500 italic mt-0.5">({suffix})</div>}
                                        </td>
                                        <td className="px-4 py-2">
                                            <div className="font-bold text-app-primary">{contract.customerInfo?.name || 'Chưa cập nhật'}</div>
                                        </td>
                                        <td className="px-4 py-2">{new Date(contract.creationDate).toLocaleDateString('vi-VN')}</td>

                                        {showFinancials && (
                                            <td className="px-4 py-2 text-right font-mono text-green-600">{contract.finalAmount.toLocaleString('vi-VN')} đ</td>
                                        )}
                                        {showFinancials && (
                                            <td className="px-4 py-2 text-right font-mono text-red-500">{remaining > 0 ? remaining.toLocaleString('vi-VN') : 0} đ</td>
                                        )}

                                        <td className="px-4 py-2 text-center">
                                            {contract.status !== 'Đã hủy' ? (
                                                <MissingInfoCell
                                                    validation={validation}
                                                    contractId={contract.id}
                                                    isOpen={openMissingInfoId === contract.id}
                                                    onToggle={handleToggleMissingInfo}
                                                    onClickItem={handleOpenContractWithFocus}
                                                    isNearBottom={paginatedContracts.length > 4 && index >= paginatedContracts.length - 3}
                                                />
                                            ) : <span className="text-xs text-gray-400 italic">--</span>}
                                        </td>
                                        <td className="px-4 py-2 text-center">
                                            <div className={`inline-flex flex-col px-2 py-1 rounded-md border text-xs w-full max-w-[200px] items-center ${timeline.colorClass}`}>
                                                <div className="font-bold">
                                                    {timeline.statusLabel}{timeline.dateLabel ? `: ${timeline.dateLabel}` : ''}
                                                </div>
                                                {timeline.events.length > 0 && (
                                                    <ul className="list-disc list-inside text-left w-full mt-0.5 space-y-0.5" style={{ fontSize: '10px' }}>
                                                        {timeline.events.map((event, i) => (
                                                            <li key={i} className="truncate">{event}</li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-2 text-center"><button onClick={() => setSelectedContract(contract)} className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white text-xs font-bold py-1 px-3 rounded-md shadow-sm transition-colors">Xem chi tiết</button></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {contracts.length > 0 && filteredContracts.length === 0 && <p className="p-8 text-center text-app-secondary">Không tìm thấy hợp đồng nào khớp với bộ lọc.</p>}
                    {contracts.length === 0 && <p className="p-8 text-center text-app-secondary">Chưa có hợp đồng nào được tạo.</p>}
                </div>

                {/* Pagination Controls */}
                <div className="p-4 border-t border-app bg-app-bg/30 flex justify-between items-center">
                    <div className="text-xs text-gray-500">
                        Hiển thị <strong>{paginatedContracts.length}</strong> / <strong>{totalItems}</strong> hợp đồng
                    </div>

                    <div className="flex items-center gap-2">
                        <select
                            value={itemsPerPage}
                            onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                            className="p-1 border rounded text-xs bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600"
                        >
                            <option value="10">10 / trang</option>
                            <option value="20">20 / trang</option>
                            <option value="50">50 / trang</option>
                            <option value="100">100 / trang</option>
                        </select>

                        <div className="flex items-center rounded-md border border-gray-300 dark:border-gray-600 overflow-hidden">
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ChevronLeftIcon className="h-4 w-4" />
                            </button>
                            <span className="px-3 text-xs font-medium border-x border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 h-full flex items-center">
                                {currentPage} / {totalPages || 1}
                            </span>
                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages || totalPages === 0}
                                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ChevronRightIcon className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
export default ContractList;
