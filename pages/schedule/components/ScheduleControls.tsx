
import React, { useMemo } from 'react';
import { ViewMode } from '../Schedule';
import { Staff, Contract } from '../../../types';
import { TEAMS } from '../../../constants';
import { getVietnamToday } from '../../../utils/dateUtils';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { useAuth } from '../../../contexts/AuthContext';
import { FilterIcon, ChevronDownIcon, ChevronUpIcon, ArrowsPointingOutIcon, ArrowsPointingInIcon } from '../../contracts/components/shared/Icons';

interface ScheduleControlsProps {
    currentDate: Date;
    setCurrentDate: (date: Date) => void;
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
    staffFilter: string;
    setStaffFilter: (id: string) => void;
    typeFilter: string;
    setTypeFilter: (type: string) => void;
    staffList: Staff[];
    eventTypes: string[];
    onAddEventClick: () => void;
    contracts: Contract[];
    contractFilter: string;
    setContractFilter: (id: string) => void;
    isExpanded: boolean;
    onToggleExpand: () => void;
    isFullScreen: boolean;
    onToggleFullScreen: () => void;
}

const ScheduleControls: React.FC<ScheduleControlsProps> = ({
    currentDate, setCurrentDate, viewMode, setViewMode,
    staffFilter, setStaffFilter, typeFilter, setTypeFilter,
    staffList, eventTypes, onAddEventClick,
    contracts, contractFilter, setContractFilter,
    isExpanded, onToggleExpand,
    isFullScreen, onToggleFullScreen
}) => {
    const { user, checkPermission } = useAuth();

    const changeMonth = (amount: number) => {
        const newDate = new Date(currentDate);
        newDate.setDate(1); 
        newDate.setMonth(newDate.getMonth() + amount);
        setCurrentDate(newDate);
    };

    const getMonthDisplay = () => {
        return `Tháng ${currentDate.getMonth() + 1}, ${currentDate.getFullYear()}`;
    };

    const contractOptions = useMemo(() => contracts.map(c => ({
        value: c.id,
        label: `${c.id} - ${c.customerInfo.name}`
    })), [contracts]);

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isSale = checkPermission(['Sale']); 
    const canViewAll = isManager || isSale;
    const isReception = user?.team === 'Lễ Tân';
    const isFreelancer = user?.title === 'Freelancer';

    const handleClearFilters = () => {
        if (canViewAll) {
             setStaffFilter('all');
        } else if (user) {
             // If Freelancer, reset to self. If regular staff, reset to Team view
             setStaffFilter(isFreelancer ? String(user.id) : `team-${user.team}`);
        }
        setTypeFilter('all');
        setContractFilter('');
    };

    return (
        <div className={`flex-shrink-0 bg-app-card border-b border-app transition-all duration-300 ${isExpanded ? 'p-4 rounded-b-lg shadow-sm mb-4' : 'px-4 py-2 border-b shadow-sm'}`}>
            {/* Top row: Navigation & Toggle */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    {/* Navigation Controls */}
                    <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1 border border-app">
                        <button onClick={() => changeMonth(-1)} className="p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-md transition-colors text-gray-600 dark:text-gray-300">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <span className="px-3 font-bold text-sm text-app-primary min-w-[100px] text-center select-none">{getMonthDisplay()}</span>
                        <button onClick={() => changeMonth(1)} className="p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-md transition-colors text-gray-600 dark:text-gray-300">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        </button>
                        <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1"></div>
                        <button onClick={() => setCurrentDate(getVietnamToday())} className="px-2 py-1 text-xs font-semibold text-[var(--color-accent-600)] hover:underline">Hôm nay</button>
                    </div>

                    {/* Quick Add Button (Always Visible) */}
                    <button onClick={onAddEventClick} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-md text-xs font-bold hover:bg-green-700 shadow-sm transition-transform active:scale-95">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                        <span>Thêm lịch</span>
                    </button>
                </div>

                <div className="flex items-center gap-3">
                     {/* View Switcher */}
                     <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-1 border border-app">
                        <button onClick={() => setViewMode('list')} className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-600 shadow text-blue-600' : 'text-gray-500'}`}>List</button>
                        <button onClick={() => setViewMode('board')} className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${viewMode === 'board' ? 'bg-white dark:bg-gray-600 shadow text-blue-600' : 'text-gray-500'}`}>Board</button>
                    </div>

                    {/* Full Screen Toggle */}
                    <button 
                        onClick={onToggleFullScreen}
                        className={`p-1.5 rounded-md border border-app bg-white dark:bg-gray-800 hover:text-blue-600 hover:border-blue-300 transition-colors ${isFullScreen ? 'text-blue-600 border-blue-300' : 'text-gray-600'}`}
                        title={isFullScreen ? "Thu nhỏ" : "Toàn màn hình"}
                    >
                        {isFullScreen ? <ArrowsPointingInIcon className="h-4 w-4" /> : <ArrowsPointingOutIcon className="h-4 w-4" />}
                    </button>

                    {/* Expand/Collapse Toggle */}
                    <button 
                        onClick={onToggleExpand}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold border transition-colors ${isExpanded ? 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300' : 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'}`}
                        title={isExpanded ? "Thu gọn bộ lọc" : "Mở rộng bộ lọc"}
                    >
                        <FilterIcon className="h-3 w-3" />
                        <span>{isExpanded ? 'Ẩn bộ lọc' : 'Bộ lọc'}</span>
                        {isExpanded ? <ChevronUpIcon className="h-3 w-3" /> : <ChevronDownIcon className="h-3 w-3" />}
                    </button>
                </div>
            </div>
            
            {/* Collapsible Filters Area */}
            {isExpanded && (
                <div className="mt-4 pt-4 border-t border-app animate-fade-in">
                    <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-xs font-bold uppercase text-app-secondary">Lọc theo:</span>
                        
                        <div className="min-w-[180px]">
                            <select 
                                value={staffFilter} 
                                onChange={e => setStaffFilter(e.target.value)} 
                                className="block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-app focus:ring-blue-500 focus:border-blue-500"
                                disabled={isFreelancer} // Optional: Visually disable if restricted
                            >
                                {canViewAll ? (
                                    <>
                                        <option value="all">Tất cả nhân sự</option>
                                        {TEAMS.map(team => (
                                            <optgroup key={team} label={`Team ${team}`}>
                                                <option value={`team-${team}`}>Tất cả Team {team}</option>
                                                {staffList.filter(s => s.team === team).map(s => (<option key={s.id} value={s.id}>{s.name}</option>))}
                                            </optgroup>
                                        ))}
                                    </>
                                ) : isFreelancer && user ? (
                                     // FREELANCER VIEW: ONLY ME
                                     <option value={String(user.id)}>Cá nhân tôi ({user.name})</option>
                                ) : isReception && user ? (
                                    <>
                                        <option value={`team-Lễ Tân`}>Cả Team Lễ Tân</option>
                                        <option value={String(user.id)}>Cá nhân tôi ({user.name})</option>
                                    </>
                                ) : user ? (
                                    <>
                                        <option value={`team-${user.team}`}>Cả Team {user.team}</option>
                                        <option value={String(user.id)}>Cá nhân tôi ({user.name})</option>
                                    </>
                                ) : null}
                            </select>
                        </div>

                        <div className="min-w-[160px]">
                             <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-app focus:ring-blue-500 focus:border-blue-500">
                                <option value="all">Tất cả hạng mục</option>
                                {eventTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>

                        <div className="min-w-[220px]">
                            <SmartSearchSelect
                                value={contractFilter}
                                onChange={setContractFilter}
                                options={[{value: '', label: 'Tất cả hợp đồng'}, ...contractOptions]}
                                placeholder="Tìm theo Hợp đồng..."
                                className="block w-full p-2 border rounded-md text-sm bg-white dark:bg-gray-800 border-app"
                            />
                        </div>

                        <button onClick={handleClearFilters} className="text-xs text-red-500 hover:text-red-700 hover:underline px-2">
                            Xóa lọc
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ScheduleControls;
