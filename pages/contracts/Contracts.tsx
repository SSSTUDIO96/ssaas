
import React, { useEffect, useMemo } from 'react';
import { Page, Contract } from '../../types';
import { useContracts } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import CreateContractForm from './components/CreateContractForm';
import ContractList from './components/ContractList';

interface ContractsProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Contracts: React.FC<ContractsProps> = ({ activePage, setActivePage }) => {
    const { contracts, saveContract, updateContract } = useContracts();
    const { user, checkPermission } = useAuth();

    // Check permissions — allow if Sale or Lễ Tân is primary team OR any secondary team
    const userTeams = [user?.team, ...(user?.secondaryTeams || [])];
    const canCreate = userTeams.includes('Sale') || userTeams.includes('Lễ Tân') || checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // Restricted view for normal Photo/Makeup staff (non-leaders)
    const isRestricted = (user?.team === 'Photo' || user?.team === 'Makeup') && !checkPermission(undefined, ['Leader', 'Giám Đốc', 'Phó giám đốc']);

    const tabs = useMemo(() => {
        const t = [
            { id: 'hop-dong-tao-moi', label: 'Tạo mới hợp đồng', show: canCreate },
            { id: 'hop-dong-danh-sach', label: 'Danh sách hợp đồng', show: true }
        ];
        return t.filter(x => x.show);
    }, [canCreate]);

    // Redirect from parent 'hop-dong' to the default tab
    useEffect(() => {
        if (activePage === 'hop-dong') {
            setActivePage('hop-dong-danh-sach');
        }
        // Redirect if trying to access restricted tab
        if (activePage === 'hop-dong-tao-moi' && !canCreate) {
            setActivePage('hop-dong-danh-sach');
        }
    }, [activePage, setActivePage, canCreate]);

    const activeTabId = activePage;

    // Filter contracts for restricted users
    const visibleContracts = useMemo(() => {
        if (!isRestricted) {
            return contracts;
        }

        // Filter contracts relevant to the user
        return contracts.filter(c => {
            const mainItem = (c.items || []).find(i => i.type === 'Gói Combo');
            if (!mainItem) return false;

            // Check if user is assigned in Shoot Day
            if (mainItem.shootDayInfo?.personnel?.[user!.team] === user!.id) return true;

            // Check if user is assigned in Post-Production (for Photo/Edit)
            if (user!.team === 'Photo' && mainItem.productHandoverInfo?.assignedStaffId === user!.id) return true;

            // Check if user is assigned in Event Day
            if (mainItem.studioWeddingDetails) {
                const { engagementDay, weddingDay } = mainItem.studioWeddingDetails;

                const checkDay = (day: any) => {
                    if (user!.team === 'Makeup') {
                        if (day.makeup.staffId === user!.id) return true;
                        if (day.makeup.extraServices?.some((es: any) => es.staffId === user!.id)) return true;
                        // Check nested assignments
                        if (day.makeup.extraServices?.some((es: any) => es.assignments?.some((ass: any) => ass.staffId === user!.id))) return true;
                    }
                    if (user!.team === 'Photo' && day.photography.staffId === user!.id) return true;
                    return false;
                };

                if (checkDay(engagementDay)) return true;
                if (checkDay(weddingDay)) return true;
            }

            return false;
        });
    }, [contracts, isRestricted, user]);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold text-app-primary">Quản lý Hợp Đồng</h2>
            </div>

            <div className="bg-app-card rounded-lg shadow-md">
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6" aria-label="Tabs">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActivePage(tab.id as Page)}
                                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                    ${activeTabId === tab.id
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
                <div className="p-6 md:p-8">
                    {activeTabId === 'hop-dong-tao-moi' && canCreate && <CreateContractForm onSaveContract={saveContract} setActivePage={setActivePage} />}
                    {activeTabId === 'hop-dong-danh-sach' && <ContractList contracts={visibleContracts} updateContract={updateContract} />}
                </div>
            </div>
        </div>
    );
};

export default Contracts;
