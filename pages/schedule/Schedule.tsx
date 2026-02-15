
import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useScheduleData, FormattedEvent } from './useScheduleData';
import ScheduleControls from './components/ScheduleControls';
import ListView from './components/ListView';
import BoardView from './components/BoardView';
import { usePersonnel, useContracts } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { Contract, AdHocEvent, Page, ConceptShoot } from '../../types';
import ContractDetailModal from '../contracts/components/ContractDetailModal';
import AddAdHocEventModal from './components/AddAdHocEventModal';
import AddConceptShootModal from '../concept-shoots/components/AddConceptShootModal';
import { MENU_ITEMS } from '../../constants';
import LeaveRequestForm from './components/LeaveRequestForm';
import LateDeliveryReport from './components/LateDeliveryReport';
import { getVietnamToday } from '../../utils/dateUtils';
import {
    CameraIcon,
    SparklesIcon,
    PhotoIcon,
    DocumentTextIcon,
    TshirtIcon,
    DressIcon, // Import DressIcon
    CheckBadgeIcon,
    ArrowUpIcon,
    ArrowDownIcon
} from '../contracts/components/shared/Icons';

export type ViewMode = 'list' | 'board';

interface ScheduleProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

// --- Schedule Summary Component ---
const ScheduleSummary: React.FC<{
    events: FormattedEvent[];
    activeFilter: string | null;
    onFilterChange: (filter: string | null) => void;
}> = ({ events, activeFilter, onFilterChange }) => {
    const summary = useMemo(() => {
        const counts = {
            photo: 0,
            makeup: 0,
            file: 0,
            print: 0,
            pickup_eng: 0,
            pickup_wed: 0,
            pickup_merged: 0,
            return_eng: 0,
            return_wed: 0,
            return_merged: 0,
            all: events.length
        };

        events.forEach(e => {
            const title = e.title.toLowerCase();
            const type = e.type;

            if (type.includes('Chụp ảnh')) counts.photo++;
            if (type.includes('Makeup') || type === 'Chụp ảnh Studio') counts.makeup++;
            if (type === 'Bàn giao Ảnh sửa') counts.file++;
            if (type === 'Bàn giao Ảnh in') counts.print++;

            if (title.includes('lấy')) {
                if (title.includes('cưới hỏi')) counts.pickup_merged++;
                else if (title.includes('ăn hỏi')) counts.pickup_eng++;
                else if (title.includes('cưới')) counts.pickup_wed++;
            }

            if (title.includes('trả')) {
                if (title.includes('cưới hỏi')) counts.return_merged++;
                else if (title.includes('ăn hỏi')) counts.return_eng++;
                else if (title.includes('cưới')) counts.return_wed++;
            }
        });

        return counts;
    }, [events]);

    // Helper for composite icons (Dress + Arrow) - UPDATED
    const CostumeIcon = ({ direction }: { direction: 'out' | 'in' }) => (
        <div className="relative flex items-center justify-center w-5 h-5">
            <DressIcon className="h-4 w-4" />
            <div className={`absolute -right-1 -bottom-1 w-2.5 h-2.5 rounded-full flex items-center justify-center border border-white ${direction === 'out' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                {direction === 'out' ? <ArrowUpIcon className="h-2 w-2 transform rotate-45" /> : <ArrowDownIcon className="h-2 w-2" />}
            </div>
        </div>
    );

    const items = [
        { id: 'all', label: 'Tất cả', count: summary.all, icon: <CheckBadgeIcon className="h-4 w-4" />, color: 'bg-gray-100 text-gray-700 border-gray-200' },

        // 1. Photo -> Camera Icon
        { id: 'photo', label: 'Chụp ảnh', count: summary.photo, icon: <CameraIcon className="h-4 w-4" />, color: 'bg-blue-100 text-blue-700 border-blue-200' },

        { id: 'makeup', label: 'Makeup', count: summary.makeup, icon: <SparklesIcon className="h-4 w-4" />, color: 'bg-pink-100 text-pink-700 border-pink-200' },

        // 2. File -> Document Icon + "Trả File ảnh sửa"
        { id: 'file', label: 'Trả File ảnh sửa', count: summary.file, icon: <DocumentTextIcon className="h-4 w-4" />, color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },

        // 3. Print -> Picture Frame (PhotoIcon)
        { id: 'print', label: 'Trả Ảnh in', count: summary.print, icon: <PhotoIcon className="h-4 w-4" />, color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },

        // 4. Costumes -> Dress + Arrow
        { id: 'pickup_merged', label: 'Lấy trang phục (Cưới, Ăn hỏi chung)', count: summary.pickup_merged, icon: <CostumeIcon direction="out" />, color: 'bg-teal-100 text-teal-800 border-teal-200' },
        { id: 'pickup_eng', label: 'Lấy trang phục Ăn hỏi', count: summary.pickup_eng, icon: <CostumeIcon direction="out" />, color: 'bg-lime-100 text-lime-800 border-lime-200' },
        { id: 'pickup_wed', label: 'Lấy trang phục Cưới', count: summary.pickup_wed, icon: <CostumeIcon direction="out" />, color: 'bg-green-100 text-green-700 border-green-200' },

        { id: 'return_merged', label: 'Trả trang phục (Cưới, Ăn hỏi chung)', count: summary.return_merged, icon: <CostumeIcon direction="in" />, color: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200' },
        { id: 'return_eng', label: 'Trả trang phục Ăn hỏi', count: summary.return_eng, icon: <CostumeIcon direction="in" />, color: 'bg-orange-100 text-orange-700 border-orange-200' },
        { id: 'return_wed', label: 'Trả trang phục Cưới', count: summary.return_wed, icon: <CostumeIcon direction="in" />, color: 'bg-red-100 text-red-700 border-red-200' },
    ];

    return (
        <div className="flex gap-3 overflow-x-auto pb-2 pt-1 hide-scrollbar">
            {items.map(item => (
                <button
                    key={item.id}
                    onClick={() => onFilterChange(activeFilter === item.id ? null : item.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap transition-all ${(activeFilter === item.id || (!activeFilter && item.id === 'all'))
                            ? 'bg-gray-800 text-white shadow-md scale-105'
                            : `${item.color} hover:opacity-80`
                        }`}
                >
                    {item.icon}
                    <span>{item.label}</span>
                    <span className="ml-1 bg-white/30 px-1.5 rounded-full text-[10px]">{item.count}</span>
                </button>
            ))}
        </div>
    );
};

const Schedule: React.FC<ScheduleProps> = ({ activePage, setActivePage }) => {
    const { user, checkPermission } = useAuth();
    const [currentDate, setCurrentDate] = useState(getVietnamToday());
    const [viewMode, setViewMode] = useState<ViewMode>('board');

    // UI State: Filter Panel Expansion
    const [isFiltersExpanded, setIsFiltersExpanded] = useState(false); // Default hidden to save space
    const [isFullScreen, setIsFullScreen] = useState(false); // New Full Screen State

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isExecutive = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const isFreelancer = user?.title === 'Freelancer';

    const isSale = checkPermission(['Sale']);
    const canViewAll = isManager || isSale;

    const [staffFilter, setStaffFilter] = useState<string>(() => {
        if (canViewAll) return 'all';
        // Freelancer can ONLY view their own schedule
        if (isFreelancer && user) return String(user.id);
        if (user) return `team-${user.team}`;
        return 'all';
    });

    const [typeFilter, setTypeFilter] = useState<string>('all');
    const [contractFilter, setContractFilter] = useState<string>('');
    const [summaryFilter, setSummaryFilter] = useState<string | null>(null);

    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [selectedConceptShoot, setSelectedConceptShoot] = useState<ConceptShoot | null>(null);
    const [initialFocusField, setInitialFocusField] = useState<string | null>(null);
    const [isAdHocModalOpen, setIsAdHocModalOpen] = useState(false);

    const { staffList } = usePersonnel();
    const { contracts, updateContract, addAdHocEvent, addLeaveRequest, leaveRequests, conceptShoots, updateConceptShoot } = useContracts();
    const { allEvents, eventTypes } = useScheduleData();

    const scheduleMenu = MENU_ITEMS.find(item => item.id === 'lich-lam-viec');
    let allTabs = scheduleMenu?.children ? [...scheduleMenu.children] : [];

    if (isExecutive && !allTabs.find(t => t.id === 'lich-lam-viec-bao-cao-tre')) {
        allTabs.push({ id: 'lich-lam-viec-bao-cao-tre', label: 'Báo cáo Trễ hạn (KPI)' });
    }

    useEffect(() => {
        if (activePage === 'lich-lam-viec') {
            setActivePage('lich-lam-viec-xem-lich');
        }
    }, [activePage, setActivePage]);

    useEffect(() => {
        if (selectedContract) {
            const updatedVersion = contracts.find(c => c.id === selectedContract.id);
            if (updatedVersion && JSON.stringify(updatedVersion) !== JSON.stringify(selectedContract)) {
                setSelectedContract(updatedVersion);
            }
        }
    }, [contracts, selectedContract]);

    // Handle Escape key to exit full screen
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isFullScreen) {
                setIsFullScreen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isFullScreen]);

    // --- DEEP LINKING HANDLER (Notifications) ---
    useEffect(() => {
        const handleDeepLink = () => {
            // Read params from hash (e.g. #contractId=123)
            const hash = window.location.hash;
            if (!hash) return;

            const params = new URLSearchParams(hash.substring(1)); // Remove leading #
            const contractId = params.get('contractId');
            const conceptShootId = params.get('conceptShootId');

            if (contractId) {
                const contract = contracts.find(c => c.id === contractId);
                if (contract) {
                    setSelectedContract(contract);
                    // Clear hash to consume the action
                    window.history.replaceState(null, '', window.location.pathname);
                }
            } else if (conceptShootId) {
                const shoot = conceptShoots.find(s => s.id === conceptShootId);
                if (shoot) {
                    setSelectedConceptShoot(shoot);
                    window.history.replaceState(null, '', window.location.pathname);
                }
            }
        };

        if (contracts.length > 0 && conceptShoots.length > 0) {
            handleDeepLink();
        }
    }, [contracts, conceptShoots]);

    const eventsInMonth = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        return allEvents.filter(event => {
            const d = new Date(event.date);
            return d.getFullYear() === year && d.getMonth() === month;
        });
    }, [allEvents, currentDate]);


    const filteredEvents = useMemo(() => {
        return allEvents.filter(event => {
            if (user?.team === 'Lễ Tân' && (event.title.includes('Trả ảnh gốc') || event.type.includes('KPI'))) {
                return false;
            }

            // --- LOGIC LỌC NGHIÊM NGẶT CHO FREELANCER ---
            if (isFreelancer && user) {
                // Freelancer chỉ thấy event mà họ được gán
                const isAssigned = event.staff.some(s => s.id === user.id);
                if (!isAssigned) return false;
            }
            // ----------------------------------------------

            let staffMatch = false;
            if (staffFilter === 'all') {
                staffMatch = true;
            } else if (staffFilter.startsWith('team-')) {
                const team = staffFilter.split('-')[1];
                staffMatch = event.staff.some(s => s.team === team) ||
                    (team === 'Photo' && event.type.includes('Chụp ảnh')) ||
                    (team === 'Makeup' && event.type.includes('Makeup')) ||
                    (team === 'Lễ Tân' && (event.type.includes('Bàn giao') || event.type.includes('Thử đồ') || event.type === 'Chụp Concept Mẫu'));
            } else {
                staffMatch = event.staff.some(s => String(s.id) === staffFilter);
            }

            // Logic cho nhân viên chính thức (không phải Freelancer/Manager/Sale)
            if (!canViewAll && !isFreelancer && user) {
                if (staffFilter === 'all') {
                    if (event.staff.some(s => s.team === user.team) ||
                        (user.team === 'Photo' && event.type.includes('Chụp ảnh')) ||
                        (user.team === 'Makeup' && event.type.includes('Makeup')) ||
                        (user.team === 'Lễ Tân' && (event.type.includes('Bàn giao') || event.type.includes('Thử đồ') || event.title.includes('Studio') || event.type === 'Chụp Concept Mẫu'))) {
                    } else {
                        return false;
                    }
                }
                if (staffFilter.startsWith('team-') && staffFilter !== `team-${user.team}`) {
                    return false;
                }
            }
            let typeMatch = true;
            if (summaryFilter && summaryFilter !== 'all') {
                const title = event.title.toLowerCase();
                switch (summaryFilter) {
                    case 'photo': typeMatch = event.type.includes('Chụp ảnh'); break;
                    case 'makeup': typeMatch = event.type.includes('Makeup') || event.type === 'Chụp ảnh Studio'; break;
                    case 'file': typeMatch = event.type === 'Bàn giao Ảnh sửa'; break;
                    case 'print': typeMatch = event.type === 'Bàn giao Ảnh in'; break;

                    // Updated Filter Logic for new specific titles
                    case 'pickup_merged': typeMatch = title.includes('lấy') && title.includes('cưới hỏi'); break;
                    case 'pickup_eng': typeMatch = title.includes('lấy') && title.includes('ăn hỏi'); break;
                    case 'pickup_wed': typeMatch = title.includes('lấy') && title.includes('cưới') && !title.includes('cưới hỏi'); break;

                    case 'return_merged': typeMatch = title.includes('trả') && title.includes('cưới hỏi'); break;
                    case 'return_eng': typeMatch = title.includes('trả') && title.includes('ăn hỏi'); break;
                    case 'return_wed': typeMatch = title.includes('trả') && title.includes('cưới') && !title.includes('cưới hỏi'); break;

                    default: typeMatch = true;
                }
            } else {
                typeMatch = typeFilter === 'all' || event.type === typeFilter;
            }

            const contractMatch = !contractFilter || event.contractId === contractFilter;
            return staffMatch && typeMatch && contractMatch;
        });
    }, [allEvents, staffFilter, typeFilter, contractFilter, canViewAll, user, summaryFilter, isFreelancer]);

    const handleEventClick = (event: FormattedEvent) => {
        if (!event.contractId) return;

        const contract = contracts.find(c => c.id === event.contractId);
        if (contract) {
            setSelectedContract(contract);
            let focusField = event.focusField;
            if (!canViewAll && user && (user.team === 'Photo' || user.team === 'Makeup')) {
                if (focusField.startsWith('shootDayInfo')) focusField = 'view:shootDayInfo';
                else if (focusField.startsWith('studioWeddingDetails')) focusField = 'view:studioWeddingDetails';
            }
            setInitialFocusField(focusField);
            return;
        }
        const conceptShoot = conceptShoots.find(c => c.id === event.contractId);
        if (conceptShoot) {
            setSelectedConceptShoot(conceptShoot);
            return;
        }
    };

    const handleCloseModal = () => {
        setSelectedContract(null);
        setSelectedConceptShoot(null);
        setInitialFocusField(null);
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setSelectedContract(updatedContract);
    };

    const handleUpdateConceptShoot = (updatedShoot: Omit<ConceptShoot, 'id'>) => {
        if (selectedConceptShoot) {
            updateConceptShoot({ ...updatedShoot, id: selectedConceptShoot.id, editHistory: selectedConceptShoot.editHistory || [] });
            setSelectedConceptShoot(null);
        }
    };

    const handleAddAdHocEvent = (event: AdHocEvent) => {
        addAdHocEvent(event);
        setIsAdHocModalOpen(false);
    };

    const handleSummaryFilterChange = (filter: string | null) => {
        setSummaryFilter(filter);
        if (filter && filter !== 'all') {
            setTypeFilter('all');
            // Auto switch to list view for better visibility of tasks
            setViewMode('list');
        }
    };

    const renderContent = () => {
        if (activePage === 'lich-lam-viec-xin-nghi-phep') {
            return <LeaveRequestForm staffList={staffList} onAddLeaveRequest={addLeaveRequest} />;
        }
        if (activePage === 'lich-lam-viec-bao-cao-tre' && isExecutive) {
            return <LateDeliveryReport contracts={contracts} staffList={staffList} onViewContract={(id) => { const c = contracts.find(x => x.id === id); if (c) setSelectedContract(c); }} />;
        }

        const calendarContent = (
            <div className={isFullScreen ? "fixed inset-0 z-[9999] bg-app-bg flex flex-col" : "flex flex-col h-full overflow-hidden"}>
                <ScheduleControls
                    currentDate={currentDate}
                    setCurrentDate={setCurrentDate}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    staffFilter={staffFilter}
                    setStaffFilter={setStaffFilter}
                    typeFilter={typeFilter}
                    setTypeFilter={(val) => { setTypeFilter(val); setSummaryFilter(null); }}
                    staffList={staffList}
                    eventTypes={eventTypes}
                    onAddEventClick={() => setIsAdHocModalOpen(true)}
                    contracts={contracts}
                    contractFilter={contractFilter}
                    setContractFilter={setContractFilter}
                    isExpanded={isFiltersExpanded}
                    onToggleExpand={() => setIsFiltersExpanded(!isFiltersExpanded)}
                    isFullScreen={isFullScreen}
                    onToggleFullScreen={() => setIsFullScreen(!isFullScreen)}
                />

                {/* Conditional Rendering of Summary based on expansion */}
                {isFiltersExpanded && (
                    <div className="px-4 py-2 bg-white dark:bg-gray-800 border-x border-b border-app shrink-0 animate-fade-in-up">
                        <ScheduleSummary
                            events={eventsInMonth}
                            activeFilter={summaryFilter}
                            onFilterChange={handleSummaryFilterChange}
                        />
                    </div>
                )}

                {/* Board View Container - h-full to fit remaining space */}
                {/* REMOVE overflow-y-auto here to allow BoardView to manage its own scrolling or fit */}
                <div className={`flex-grow flex flex-col min-h-0 relative overflow-hidden ${isFullScreen ? 'p-0' : ''}`}>
                    {viewMode === 'list' ? (
                        <div className="overflow-y-auto h-full custom-scrollbar">
                            <ListView events={filteredEvents} onEventClick={handleEventClick} currentDate={currentDate} />
                        </div>
                    ) : (
                        <BoardView events={filteredEvents} currentDate={currentDate} onEventClick={handleEventClick} />
                    )}
                </div>
            </div>
        );

        // Use React Portal to render outside the current DOM hierarchy (attached to body)
        // This ensures z-index works correctly regardless of parent stacking contexts.
        if (isFullScreen) {
            return createPortal(calendarContent, document.body);
        }

        return calendarContent;
    };

    return (
        <div className="space-y-6 h-full flex flex-col">
            {selectedContract && (
                <ContractDetailModal
                    contract={selectedContract}
                    onClose={handleCloseModal}
                    onUpdateContract={handleUpdateContract}
                    initialFocusField={initialFocusField}
                />
            )}

            {selectedConceptShoot && (
                <AddConceptShootModal
                    isOpen={!!selectedConceptShoot}
                    onClose={() => setSelectedConceptShoot(null)}
                    onSave={handleUpdateConceptShoot}
                    existingShoot={selectedConceptShoot}
                />
            )}

            <AddAdHocEventModal
                isOpen={isAdHocModalOpen}
                onClose={() => setIsAdHocModalOpen(false)}
                onSave={handleAddAdHocEvent}
                staffList={staffList}
                currentDate={currentDate}
                contracts={contracts}
            />

            {!isFullScreen && (
                <>
                    <div className="flex justify-between items-center shrink-0">
                        <h2 className="text-3xl font-bold text-app-primary">Lịch Làm Việc</h2>
                    </div>

                    <div className="bg-app-card rounded-lg shadow-md border border-app h-full flex flex-col overflow-hidden">
                        <div className="border-b border-app shrink-0">
                            <nav className="-mb-px flex space-x-6 px-6" aria-label="Tabs">
                                {allTabs.map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActivePage(tab.id as Page)}
                                        className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                            ${activePage === tab.id
                                                ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                                : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                            }
                                        `}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </nav>
                        </div>

                        <div className="flex-grow p-0 overflow-hidden flex flex-col relative">
                            {renderContent()}
                        </div>
                    </div>
                </>
            )}

            {/* When full screen, renderContent handles the portal, so we just call it.
                If activePage is NOT calendar, it renders other components normally. 
                But since isFullScreen is controlled inside ScheduleControls which is part of Calendar view,
                we should be fine. */}
            {isFullScreen && renderContent()}
        </div>
    );
};

export default Schedule;
