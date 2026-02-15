
import React, { useMemo, useEffect } from 'react';
import { Page } from '../../types';
import { useContracts, useInventory, usePersonnel } from '../../contexts/AppContext'; 
import { MENU_ITEMS } from '../../constants';
import LeaveApprovalList from './LeaveApprovalList';
import PurchaseOrderApprovalList from './PurchaseOrderApprovalList';
import PasswordApprovalList from './PasswordApprovalList';
import OTApprovalList from './OTApprovalList';

interface ApprovalProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Approval: React.FC<ApprovalProps> = ({ activePage, setActivePage }) => {
    const { leaveRequests, passwordRequests, otRequests, lateEarlyRequests } = useContracts(); 
    const { purchaseOrders } = useInventory();
    
    // Tính toán số lượng chờ duyệt
    const pendingLeaveCount = useMemo(() => {
        const leaves = leaveRequests.filter(r => r.status === 'Chờ duyệt').length;
        const lateEarly = lateEarlyRequests.filter(r => r.status === 'Chờ duyệt').length;
        return leaves + lateEarly;
    }, [leaveRequests, lateEarlyRequests]);

    const pendingOTCount = useMemo(() => otRequests ? otRequests.filter(r => r.status === 'Chờ duyệt').length : 0, [otRequests]);
    const pendingPurchaseOrderCount = useMemo(() => purchaseOrders.filter(o => o.status === 'Chờ phê duyệt').length, [purchaseOrders]);
    const pendingPasswordCount = useMemo(() => passwordRequests ? passwordRequests.filter(r => r.status === 'Chờ duyệt').length : 0, [passwordRequests]);

    const approvalMenu = MENU_ITEMS.find(item => item.id === 'phe-duyet');
    let allTabs = approvalMenu?.children ? [...approvalMenu.children] : [];
    
    if (!allTabs.find(t => t.id === 'phe-duyet-ot')) {
        allTabs.splice(1, 0, { id: 'phe-duyet-ot', label: 'Duyệt OT (Làm thêm)' });
    }

    const tabs = allTabs.map(tab => ({
        ...tab,
        count: tab.id === 'phe-duyet-nghi-phep' ? pendingLeaveCount :
               tab.id === 'phe-duyet-ot' ? pendingOTCount :
               tab.id === 'phe-duyet-dat-hang' ? pendingPurchaseOrderCount : 
               tab.id === 'phe-duyet-mat-khau' ? pendingPasswordCount : 0
    }));

    useEffect(() => {
        if (activePage === 'phe-duyet') {
            setActivePage('phe-duyet-nghi-phep');
        }
    }, [activePage, setActivePage]);

    const renderTabContent = () => {
        switch (activePage) {
            case 'phe-duyet-nghi-phep':
                return <LeaveApprovalList />;
            case 'phe-duyet-ot':
                return <OTApprovalList />;
            case 'phe-duyet-dat-hang':
                return <PurchaseOrderApprovalList />;
            case 'phe-duyet-mat-khau':
                return <PasswordApprovalList />;
            default:
                if (allTabs.length > 0 && activePage.startsWith('phe-duyet')) {
                    setActivePage(allTabs[0].id as Page);
                }
                return null;
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <h2 className="text-3xl font-bold text-app-primary">Phê Duyệt</h2>
            <div className="bg-app-card rounded-lg shadow-md">
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto hide-scrollbar" aria-label="Tabs">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActivePage(tab.id as Page)}
                                /* Fix: Changed activeTab to activePage */
                                className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors relative
                                    ${activePage === tab.id
                                        ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                        : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                    }
                                `}
                            >
                                {tab.label}
                                {tab.count > 0 && (
                                    <span className="absolute -top-1 -right-3 min-w-[20px] h-5 px-1 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full shadow-sm ring-1 ring-white dark:ring-gray-800">
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>
                </div>
                <div className="p-6 md:p-8">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
};

export default Approval;
