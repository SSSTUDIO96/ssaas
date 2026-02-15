
import React, { useMemo, useEffect, useState } from 'react';
import { Contract, Page } from '../../types';
import { useContracts, useInventory, usePersonnel } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { MENU_ITEMS } from '../../constants';
import FinancialOverview from './components/FinancialOverview';
import ContractProfitability from './components/ContractProfitability';
import Payments from './components/Payments';
import Investment from './components/Investment';
import WithdrawalManagement from './components/WithdrawalManagement';
import Compensations from './components/Compensations';
import IncurredCosts from './components/IncurredCosts';
import CashFlowManagement from './components/CashFlowManagement';
import TaxDeclaration from './components/TaxDeclaration'; // NEW IMPORT
import { getVietnamToday } from '../../utils/dateUtils';
import { usePaymentManagement } from './hooks/usePaymentManagement';
import { useInvestmentData } from './hooks/useInvestmentData';
import ContractDetailModal from '../contracts/components/ContractDetailModal';
import PurchaseOrderDetailModal from '../inventory/components/PurchaseOrderDetailModal';

interface FinancialsProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Financials: React.FC<FinancialsProps> = ({ activePage, setActivePage }) => {
    const { contracts, updateContract, fixedPayments, addFixedPayment, updateFixedPayment, deleteFixedPayment, withdrawals, addWithdrawal, expenses, addExpense, deleteExpense, printPayments, addPrintPayment } = useContracts();
    const { user, checkPermission } = useAuth();

    // Set default date to Today
    const [viewDate, setViewDate] = useState<Date>(getVietnamToday());

    // Global Contract Viewer State
    const [viewingContract, setViewingContract] = useState<Contract | null>(null);

    // Permission Logic
    const financialMenu = MENU_ITEMS.find(item => item.id === 'tai-chinh-ke-toan');
    // Tabs are now fully defined in constants.tsx, no need for dynamic injection
    let allTabs = financialMenu?.children ? [...financialMenu.children] : [];

    const isManagement = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    const visibleTabs = useMemo(() => {
        if (isManagement) return allTabs;
        // Non-managers only see Cash Flow (which allows viewing/adding their own expenses)
        return allTabs.filter(t => t.id === 'tai-chinh-dong-tien');
    }, [isManagement, allTabs]);

    useEffect(() => {
        if (!visibleTabs.find(t => t.id === activePage)) {
            if (visibleTabs.length > 0) {
                setActivePage(visibleTabs[0].id as Page);
            }
        }
    }, [activePage, visibleTabs, setActivePage]);

    const paymentData = usePaymentManagement({ selectedDate: viewDate });
    // Use default month filter for global data needed by other components (like WithdrawalManagement)
    const investmentData = useInvestmentData({
        filter: {
            type: 'month',
            year: viewDate.getFullYear(),
            month: viewDate.getMonth()
        }
    });

    // Handler to open contract detail from any sub-component
    const handleViewContract = (contractId: string) => {
        const contract = contracts.find(c => c.id === contractId);
        if (contract) {
            setViewingContract(contract);
        } else {
            alert("Không tìm thấy thông tin hợp đồng này.");
        }
    };

    // NEW: Handler to open PO detail
    const [viewingPO, setViewingPO] = useState<any | null>(null);

    const { purchaseOrders, suppliers, inventoryItems } = useInventory(); // Destructure suppliers/invItems
    const { staffList } = usePersonnel();

    const handleViewPO = (poId: string) => {
        const po = purchaseOrders.find(p => p.id === poId);
        if (po) {
            setViewingPO(po);
        } else {
            alert("Không tìm thấy thông tin đơn hàng này.");
        }
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setViewingContract(updatedContract);
    };


    const renderTabContent = () => {
        switch (activePage) {
            case 'tai-chinh-tong-quan':
                return isManagement ? <FinancialOverview currentDate={viewDate} onDateChange={setViewDate} onViewContract={handleViewContract} onViewPO={handleViewPO} /> : null;
            case 'tai-chinh-dong-tien':
                // Available to everyone (filtered inside component)
                return <CashFlowManagement onViewContract={handleViewContract} />; // Add onViewPO if needed later
            case 'tai-chinh-loi-nhuan-hop-dong':
                return isManagement ? <ContractProfitability onViewContract={handleViewContract} /> : null;
            case 'tai-chinh-phat-sinh':
                return isManagement ? <IncurredCosts currentDate={viewDate} onViewContract={handleViewContract} onViewPO={handleViewPO} /> : null;
            case 'tai-chinh-thanh-toan':
                return isManagement ? <Payments
                    paymentsData={{
                        totalEstimatedSalary: 0,
                        baseSalaryAndAllowance: 0,
                        estimatedProductSalary: 0,
                        salaryPayableThisMonth: paymentData.salaryPayableThisMonth,
                        totalPrintCostPayable: paymentData.totalPrintCostPayable,
                        payablePrintDetails: paymentData.payablePrintDetails,
                        estimatedPrintCostThisMonth: paymentData.estimatedPrintCostThisMonth,
                        estimatedPrintDetails: paymentData.estimatedPrintDetails
                    }}
                    fixedPayments={fixedPayments}
                    onAdd={addFixedPayment}
                    onUpdate={updateFixedPayment}
                    onDelete={deleteFixedPayment}
                    salaryDetailsForPayment={paymentData.salaryDetailsForPayment}
                    printPayments={printPayments}
                    addPrintPayment={addPrintPayment}
                    expenses={expenses}
                    addExpense={addExpense}
                    currentDate={viewDate}
                    onDateChange={setViewDate}
                    onViewContract={handleViewContract}
                // onViewPO={handleViewPO} // Payments doesn't support it yet in props interface, skip for now or add if I update Payments props
                /> : null;
            case 'tai-chinh-dau-tu':
                return isManagement ? <Investment /> : null;
            case 'tai-chinh-rut-tien':
                return isManagement ? <WithdrawalManagement
                    withdrawals={withdrawals}
                    onAddWithdrawal={addWithdrawal}
                    previousMonthProfit={investmentData.profitPrevMonth}
                /> : null;
            case 'tai-chinh-boi-thuong':
                return isManagement ? <Compensations
                    contracts={contracts}
                    currentDate={viewDate}
                    onViewContract={handleViewContract}
                /> : null;
            case 'tai-chinh-thue':
                return isManagement ? <TaxDeclaration /> : null;
            default:
                return null;
        }
    };

    return (
        <div className="theme-finance space-y-8 relative">
            {/* Global Contract Viewer Modal (High Z-Index) */}
            {viewingContract && (
                <div style={{ position: 'relative', zIndex: 200 }}>
                    <ContractDetailModal
                        contract={viewingContract}
                        onClose={() => setViewingContract(null)}
                        onUpdateContract={handleUpdateContract}
                    />
                </div>
            )}

            {/* NEW: PO Modal */}
            {viewingPO && (
                <div style={{ position: 'relative', zIndex: 200 }}>
                    <PurchaseOrderDetailModal
                        isOpen={!!viewingPO}
                        onClose={() => setViewingPO(null)}
                        order={viewingPO}
                        supplier={suppliers.find(s => s.id === viewingPO.supplierId)}
                        buyerName={staffList.find(s => s.id === viewingPO.buyerId)?.name || 'Không rõ'}
                        inventoryItems={inventoryItems}
                    />
                </div>
            )}

            <h2 className="text-3xl font-bold text-app-primary">Tài chính & Kế toán</h2>
            <div className="bg-app-card rounded-lg shadow-md">
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto" aria-label="Tabs">
                        {visibleTabs.map((tab) => (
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
                <div className="p-6 md:p-8">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
};

export default Financials;
