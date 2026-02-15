
import React, { useState, useMemo } from 'react';
import { Page, Staff, SalaryRules } from '../../types';
import { usePersonnel, useContracts } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { MENU_ITEMS } from '../../constants';
import ImageDetailLightbox from '../../components/ImageDetailLightbox';
import { useSalaryData } from './useSalaryData';

import EmployeeInfo from './components/EmployeeInfo';
import OrgChart from './components/OrgChart';
import AddNewEmployee from './components/AddNewEmployee';
import SalaryStructure from './components/SalaryStructure';
import ProductSalary from './components/ProductSalary';
import ConsolidatedPayroll from './components/ConsolidatedPayroll';
import Policies from './components/Policies';
import SalaryDetailModal from './components/SalaryDetailModal';
import BonusPenaltyManager from './components/BonusPenaltyManager';
import TeamManager from './components/TeamManager';
import { CalendarDaysIcon, XMarkIcon } from '../contracts/components/shared/Icons';
import { Cog6ToothIcon } from '@heroicons/react/24/outline';

interface PersonnelProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Personnel: React.FC<PersonnelProps> = ({ activePage, setActivePage }) => {
    const { staffList, addEmployee, updateEmployee, salaryRules, setSalaryRules } = usePersonnel();
    const { user, checkPermission } = useAuth();
    const { actualRecords, estimatedRecords } = useSalaryData();

    // Filter out system Admin accounts from personnel views
    const filteredStaffList = useMemo(() => staffList.filter(s =>
        s.name !== 'Admin' && s.team !== 'Administrator'
    ), [staffList]);

    const [lightboxStaff, setLightboxStaff] = useState<Staff | null>(null);
    const [showTeamManager, setShowTeamManager] = useState(false);
    const [mySalaryMonth, setMySalaryMonth] = useState(() => {
        const today = new Date();
        return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    });

    // --- State cho Modal Drill-down (Thay thế context chuyển trang cũ) ---
    const [drillDownModal, setDrillDownModal] = useState<{
        isOpen: boolean;
        type: 'product' | 'bonus';
        data: any; // Chứa filters (staffId, month, type...)
    }>({ isOpen: false, type: 'product', data: null });

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isHR = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const personnelMenu = MENU_ITEMS.find(item => item.id === 'nhan-su');
    let allTabs = personnelMenu?.children ? [...personnelMenu.children] : [];

    const mySalaryTabId = 'nhan-su-luong-ca-nhan';
    if (!allTabs.find(t => t.id === mySalaryTabId)) {
        allTabs = [{ id: mySalaryTabId, label: 'Lương của tôi' }, ...allTabs];
    }

    // ADD NEW TAB MANUALLY IF NOT IN CONSTANTS YET
    const bonusTabId = 'nhan-su-thuong-phat';
    if (!allTabs.find(t => t.id === bonusTabId)) {
        const insertIndex = allTabs.findIndex(t => t.id === 'nhan-su-bang-luong-tong-hop');
        if (insertIndex > -1) {
            allTabs.splice(insertIndex, 0, { id: bonusTabId, label: 'Thưởng & Phạt' });
        } else {
            allTabs.push({ id: bonusTabId, label: 'Thưởng & Phạt' });
        }
    }

    const visibleTabs = useMemo(() => {
        if (isHR) return allTabs;

        if (isManager) {
            return allTabs.filter(t => ['nhan-su-so-do-to-chuc', 'nhan-su-thong-tin-nhan-vien', 'nhan-su-chinh-sach-quy-dinh', mySalaryTabId, 'nhan-su-luong-san-pham', bonusTabId].includes(t.id));
        }

        if (user?.title === 'Freelancer') {
            return allTabs.filter(t => [mySalaryTabId, 'nhan-su-cau-truc-luong', 'nhan-su-chinh-sach-quy-dinh'].includes(t.id));
        }

        return allTabs.filter(t => [mySalaryTabId, 'nhan-su-chinh-sach-quy-dinh'].includes(t.id));
    }, [isHR, isManager, allTabs, user?.title]);

    if (!visibleTabs.find(t => t.id === activePage)) {
        if (visibleTabs.length > 0) setActivePage(visibleTabs[0].id as Page);
    }

    const handleAddEmployee = (newEmployeeData: Omit<Staff, 'id'>) => {
        addEmployee(newEmployeeData);
        setActivePage('nhan-su-thong-tin-nhan-vien');
    };

    // --- Hàm xử lý Mở Modal Chi tiết (Thay vì chuyển trang) ---
    const handleNavigateToProductSalary = (staffId: string, month: string) => {
        setDrillDownModal({
            isOpen: true,
            type: 'product',
            data: { staffId, month, isLocked: true }
        });
    };

    const handleNavigateToBonusPenalty = (staffId: string, month: string, type: 'bonus' | 'penalty' | 'all') => {
        setDrillDownModal({
            isOpen: true,
            type: 'bonus',
            data: { staffId, month, type }
        });
    };

    const MySalaryView = () => {
        if (!user) return <p className="text-center p-8">Vui lòng đăng nhập để xem lương.</p>;

        return (
            <div className="flex flex-col space-y-4 animate-fade-in h-full">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-app gap-4">
                    <div>
                        <h3 className="text-lg font-bold text-app-primary">Bảng Lương Cá Nhân</h3>
                        <p className="text-xs text-app-secondary">Tra cứu chi tiết thu nhập, lương sản phẩm và lịch sử thanh toán.</p>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-900 p-2 rounded-xl border border-app shadow-inner">
                        <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                        <span className="text-sm font-bold text-gray-500 uppercase tracking-tighter">Kỳ lương:</span>
                        <input
                            type="month"
                            value={mySalaryMonth}
                            onChange={e => setMySalaryMonth(e.target.value)}
                            className="p-1 border-none rounded-md text-sm font-bold bg-transparent text-blue-600 focus:ring-0 outline-none"
                        />
                    </div>
                </div>

                <div className="flex-grow bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-app overflow-hidden">
                    <SalaryDetailModal
                        isOpen={true}
                        onClose={() => { }}
                        staffName={user.name}
                        staffId={user.id}
                        month={mySalaryMonth}
                        salaryInfo={user.salary}
                        actualRecords={actualRecords}
                        estimatedRecords={estimatedRecords}
                        staff={user}
                        isEmbedded={true}
                        onNavigateToProductSalary={(sid, m) => handleNavigateToProductSalary(String(sid), m)}
                        onNavigateToBonusPenalty={(sid, m, t) => handleNavigateToBonusPenalty(String(sid), m, t)}
                    />
                </div>
            </div>
        );
    };

    const renderTabContent = () => {
        switch (activePage) {
            case 'nhan-su-so-do-to-chuc': return isManager ? <OrgChart staffList={filteredStaffList} onImageClick={setLightboxStaff} /> : null;
            case 'nhan-su-them-moi': return isHR ? <AddNewEmployee onAddEmployee={handleAddEmployee} staffList={staffList} /> : null;
            case 'nhan-su-thong-tin-nhan-vien': return isManager ? <EmployeeInfo staffList={filteredStaffList} onUpdateStaff={updateEmployee} onImageClick={setLightboxStaff} /> : null;
            case 'nhan-su-cau-truc-luong': return <SalaryStructure rules={salaryRules} setRules={setSalaryRules} />;

            // Tab Lương Sản Phẩm (Dạng Full Page - Nếu truy cập trực tiếp từ menu)
            case 'nhan-su-luong-san-pham':
                return (
                    <ProductSalary
                        actualRecords={actualRecords}
                        estimatedRecords={estimatedRecords}
                        staffList={filteredStaffList}
                        initialFilters={null} // Reset filters when accessing from tab
                    />
                );

            case 'nhan-su-bang-luong-tong-hop':
                return isHR ? (
                    <ConsolidatedPayroll
                        actualRecords={actualRecords}
                        estimatedRecords={estimatedRecords}
                        staffList={filteredStaffList}
                        onNavigateToProductSalary={handleNavigateToProductSalary}
                        onNavigateToBonusPenalty={handleNavigateToBonusPenalty}
                    />
                ) : null;

            // Tab Thưởng Phạt (Dạng Full Page)
            case 'nhan-su-thuong-phat':
                return (isManager || isHR) ? (
                    <BonusPenaltyManager initialFilters={null} />
                ) : null;

            case 'nhan-su-chinh-sach-quy-dinh': return <Policies setActivePage={setActivePage} />;
            case 'nhan-su-luong-ca-nhan': return <MySalaryView />;
            default: return null;
        }
    };

    return (
        <div className="space-y-8 h-full flex flex-col relative">
            {lightboxStaff && (
                <ImageDetailLightbox
                    isOpen={!!lightboxStaff}
                    onClose={() => setLightboxStaff(null)}
                    imageUrl={lightboxStaff.avatarUrl}
                    title={lightboxStaff.name}
                    subtitle={lightboxStaff.title}
                    details={[
                        { label: 'Phòng ban', value: lightboxStaff.team },
                        { label: 'Email', value: lightboxStaff.email },
                        { label: 'SĐT', value: lightboxStaff.phone },
                    ]}
                />
            )}

            {/* --- DRILL DOWN MODAL (OVERLAY) --- */}
            {drillDownModal.isOpen && (
                <div className="fixed inset-0 bg-black/80 z-[100] flex justify-center items-center p-4 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-900 w-full max-w-7xl h-[95vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col relative border border-gray-200 dark:border-gray-800">
                        {/* Header Modal */}
                        <div className="p-4 border-b border-app flex justify-between items-center bg-gray-50 dark:bg-gray-800 shrink-0">
                            <h3 className="text-xl font-bold text-app-primary flex items-center gap-2">
                                {drillDownModal.type === 'product' ? 'Chi tiết Lương Sản Phẩm' : 'Chi tiết Thưởng & Phạt'}
                                {drillDownModal.data?.month && <span className="text-sm font-normal text-gray-500"> (Tháng {drillDownModal.data.month})</span>}
                            </h3>
                            <button
                                onClick={() => setDrillDownModal({ ...drillDownModal, isOpen: false })}
                                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
                            >
                                <XMarkIcon className="h-6 w-6 text-gray-500" />
                            </button>
                        </div>

                        {/* Content Modal */}
                        <div className="flex-grow overflow-y-auto p-6 bg-gray-100 dark:bg-black/20">
                            {drillDownModal.type === 'product' ? (
                                <ProductSalary
                                    actualRecords={actualRecords}
                                    estimatedRecords={estimatedRecords}
                                    staffList={filteredStaffList}
                                    initialFilters={drillDownModal.data}
                                />
                            ) : (
                                <BonusPenaltyManager
                                    initialFilters={drillDownModal.data}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="flex justify-between items-center shrink-0">
                <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Quản lý Nhân sự</h2>
                {isHR && (
                    <button
                        onClick={() => setShowTeamManager(true)}
                        className="flex items-center gap-2 px-3 py-2 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-xl text-sm font-bold hover:bg-indigo-200 dark:hover:bg-indigo-800/50 transition-colors"
                    >
                        <Cog6ToothIcon className="h-4 w-4" />
                        Quản lý Team
                    </button>
                )}
            </div>

            {/* Team Manager Modal */}
            <TeamManager isOpen={showTeamManager} onClose={() => setShowTeamManager(false)} />

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md flex-grow flex flex-col min-h-0">
                <div className="border-b border-gray-200 dark:border-gray-700 shrink-0">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto hide-scrollbar" aria-label="Tabs">
                        {visibleTabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setActivePage(tab.id as Page);
                                }}
                                className={`whitespace-nowrap py-4 px-1 border-b-2 font-bold text-sm transition-all duration-200
                                    ${activePage === tab.id
                                        ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                        : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                                    }
                                `}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="p-6 md:p-8 flex-grow overflow-y-auto custom-scrollbar">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
};

export default Personnel;
