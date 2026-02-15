
import React, { useState, useEffect, useMemo } from 'react';
import { Contract, Page, InventoryItem, InventoryItemVariant } from '../../types';
import { useInventory, useContracts } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { MENU_ITEMS } from '../../constants';
import Management from './components/Management';
import Suppliers from './components/Suppliers';
import PurchaseOrders from './components/PurchaseOrders';
import Processing from './components/Processing';
import UsageHistory from './components/UsageHistory';
import ContractDetailModal from '../contracts/components/ContractDetailModal';

interface InventoryProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Inventory: React.FC<InventoryProps> = ({ activePage, setActivePage }) => {
    const {
        suppliers, purchaseOrders, inventoryItems, processingItems,
        handleSaveSupplier, handleDeleteSupplier, handleSavePurchaseOrder, handleUpdatePurchaseOrder, handleDeletePurchaseOrder, handleReceiveSave,
        handleSendToProcessing, handleCompleteProcessing, handleSaveInventoryItem, handleDeleteInventoryItem,
        handleUpdateReceivedOrderAndItem
    } = useInventory();
    const { contracts, updateContract } = useContracts();
    const { user, checkPermission } = useAuth(); // Import auth

    const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
    const [initialFocusField, setInitialFocusField] = useState<string | null>(null);

    // State for Re-buy logic
    const [reorderData, setReorderData] = useState<{ item: InventoryItem, variant: InventoryItemVariant } | null>(null);
    const [initialOrderId, setInitialOrderId] = useState<string | null>(null);

    // Deep Linking Handler
    useEffect(() => {
        const hash = window.location.hash;
        if (hash) {
            const params = new URLSearchParams(hash.substring(1));
            const orderId = params.get('orderId');
            if (orderId) {
                setActivePage('kho-trang-phuc-dat-mua');
                setInitialOrderId(orderId);
                // Clear hash to consume the action
                window.history.replaceState(null, '', window.location.pathname + window.location.search);
            }
        }
    }, [setActivePage]);

    const inventoryMenu = MENU_ITEMS.find(item => item.id === 'kho-trang-phuc');

    // --- Role Based Filtering ---
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    const visibleTabs = useMemo(() => {
        const allTabs = inventoryMenu?.children ?? [];
        if (isDirector) return allTabs;

        if (user?.team === 'Sale') {
            // Sale only needs to check stock (Management)
            return allTabs.filter(tab => tab.id === 'kho-trang-phuc-quan-ly');
        }

        if (user?.team === 'Lễ Tân') {
            // Reception handles operations but maybe not supplier management
            return allTabs.filter(tab => tab.id !== 'kho-trang-phuc-nha-cung-cap');
        }

        // Default: Only Management (Read-only handled in component)
        return allTabs.filter(tab => tab.id === 'kho-trang-phuc-quan-ly');
    }, [isDirector, user, inventoryMenu]);

    useEffect(() => {
        const isValidTab = visibleTabs.some(tab => tab.id === activePage);
        if (!isValidTab) {
            const defaultTabId = visibleTabs[0]?.id || 'kho-trang-phuc-quan-ly';
            setActivePage(defaultTabId as Page);
        }
    }, [activePage, setActivePage, visibleTabs]);

    const handleOpenContract = (contractId: string, focusField: string | null) => {
        const contract = contracts.find(c => c.id === contractId);
        if (contract) {
            setSelectedContract(contract);
            setInitialFocusField(focusField);
        } else {
            alert(`Không tìm thấy hợp đồng với ID: ${contractId}`);
        }
    };

    const handleCloseModal = () => {
        setSelectedContract(null);
        setInitialFocusField(null);
    };

    const handleUpdateContract = (updatedContract: Contract) => {
        updateContract(updatedContract);
        setSelectedContract(updatedContract);
    };

    const handleReorderItem = (item: InventoryItem, variant: InventoryItemVariant) => {
        setReorderData({ item, variant });
        setActivePage('kho-trang-phuc-dat-mua');
    };

    // Determine read-only mode for Management
    // Sale: Read Only. Lễ Tân: Edit allowed (except delete maybe? Logic inside Management handles it)
    // Actually Management component has `readOnly` prop.
    const isManagementReadOnly = !isDirector && user?.team !== 'Lễ Tân';

    const renderTabContent = () => {
        switch (activePage) {
            case 'kho-trang-phuc-quan-ly':
                return <Management
                    inventoryItems={inventoryItems}
                    processingItems={processingItems}
                    onSaveItem={handleSaveInventoryItem}
                    onDeleteItem={handleDeleteInventoryItem}
                    setActivePage={setActivePage}
                    onReorder={handleReorderItem}
                    readOnly={isManagementReadOnly} // Pass readOnly prop
                />;
            case 'kho-trang-phuc-nha-cung-cap':
                return <Suppliers
                    suppliers={suppliers}
                    purchaseOrders={purchaseOrders}
                    onSave={handleSaveSupplier}
                    onDelete={handleDeleteSupplier}
                />;
            case 'kho-trang-phuc-dat-mua':
                return <PurchaseOrders
                    suppliers={suppliers}
                    purchaseOrders={purchaseOrders}
                    inventoryItems={inventoryItems}
                    onSaveSupplier={handleSaveSupplier}
                    onSaveOrder={handleSavePurchaseOrder}
                    onUpdateOrder={handleUpdatePurchaseOrder}
                    onDeleteOrder={handleDeletePurchaseOrder} // Pass DELETE handler
                    onReceiveSave={handleReceiveSave}
                    onUpdateReceivedOrderAndItem={handleUpdateReceivedOrderAndItem}
                    initialItemData={reorderData}
                    initialOrderId={initialOrderId}
                />;
            case 'kho-trang-phuc-cho-xu-ly':
                return <Processing
                    processingItems={processingItems}
                    inventoryItems={inventoryItems}
                    onSendToProcessing={handleSendToProcessing}
                    onCompleteProcessing={handleCompleteProcessing}
                    setActivePage={setActivePage}
                />;
            case 'kho-trang-phuc-lich-su-su-dung':
                return <UsageHistory inventoryItems={inventoryItems} onOpenContract={handleOpenContract} />;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-8">
            {selectedContract && (
                <ContractDetailModal
                    contract={selectedContract}
                    onClose={handleCloseModal}
                    onUpdateContract={handleUpdateContract}
                    initialFocusField={initialFocusField}
                />
            )}
            <h2 className="text-3xl font-bold text-app-primary">Kho Trang Phục</h2>

            <div className="bg-app-card rounded-lg shadow-md">
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto hide-scrollbar" aria-label="Tabs">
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

export default Inventory;
