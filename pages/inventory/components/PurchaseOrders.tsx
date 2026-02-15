
import React, { useState, useMemo } from 'react';
import { PurchaseOrder, Supplier, InventoryItem, InventoryItemVariant, ConceptShoot, Expense } from '../../../types';
import { usePersonnel, useInventory, useContracts } from '../../../contexts/AppContext';
import { useFinancialContext } from '../../../contexts/FinancialContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotification } from '../../../contexts/NotificationContext';
import ReceiveOrderModal from './ReceiveOrderModal';
import ImportStockModal from './ImportStockModal';
import EditReceivedOrderModal from './EditReceivedOrderModal';
import PurchaseOrderDetailModal from './PurchaseOrderDetailModal';
import BatchPrintLabelModal from './BatchPrintLabelModal';

// Import New Components
import PurchaseOrderForm from './purchase-orders/PurchaseOrderForm';
import PurchaseOrderList from './purchase-orders/PurchaseOrderList';
import SupplierModal from './SupplierModal';

interface PurchaseOrdersProps {
    suppliers: Supplier[];
    purchaseOrders: PurchaseOrder[];
    inventoryItems: InventoryItem[];
    onSaveSupplier: (supplier: Supplier) => Supplier | undefined;
    onSaveOrder: (order: Omit<PurchaseOrder, 'id'>) => void;
    onUpdateOrder: (order: PurchaseOrder) => void;
    onDeleteOrder?: (id: string) => void;
    onReceiveSave: (updatedOrder: PurchaseOrder, inventoryDataList: any[]) => void;
    onUpdateReceivedOrderAndItem: (updatedOrder: PurchaseOrder, updatedInventoryItem: InventoryItem) => void;
    initialItemData?: { item: InventoryItem, variant: InventoryItemVariant } | null;
    initialOrderId?: string | null;
}

const PurchaseOrders: React.FC<PurchaseOrdersProps> = ({
    suppliers,
    purchaseOrders,
    inventoryItems,
    onSaveSupplier,
    onSaveOrder,
    onUpdateOrder,
    onDeleteOrder,
    onReceiveSave,
    onUpdateReceivedOrderAndItem,
    initialItemData,
    initialOrderId
}) => {
    const { staffList } = usePersonnel();
    const { addExpense } = useContracts();
    const { expenses, deleteExpense } = useFinancialContext();
    const { user } = useAuth();
    const { notify } = useNotification();

    // View State
    const [view, setView] = useState<'list' | 'form'>(initialItemData ? 'form' : 'list');
    const [activeTab, setActiveTab] = useState<'delivery' | 'history'>('delivery');

    // Modals State
    const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
    const [orderToReceive, setOrderToReceive] = useState<PurchaseOrder | null>(null);
    const [orderToImport, setOrderToImport] = useState<PurchaseOrder | null>(null);
    const [orderToEdit, setOrderToEdit] = useState<PurchaseOrder | null>(null);
    const [viewOrder, setViewOrder] = useState<PurchaseOrder | null>(null);

    // Auto-open order from deep link
    React.useEffect(() => {
        if (initialOrderId) {
            const order = purchaseOrders.find(o => o.id === initialOrderId);
            if (order) {
                if (order.status === 'Hoàn thành' || order.status === 'Đã hủy') {
                    setActiveTab('history');
                } else {
                    setActiveTab('delivery');
                }
                setViewOrder(order);
            }
        }
    }, [initialOrderId, purchaseOrders]);

    // Batch Print Modal State (Triggered from Import Modal usually, but kept here for potential global access)
    const [itemsToPrint, setItemsToPrint] = useState<InventoryItem[]>([]);
    const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

    // Helpers
    const inventoryItemToEdit = useMemo(() => {
        if (!orderToEdit || orderToEdit.items.length > 1) return null;
        if (!orderToEdit.items[0]?.sku) return null;
        return inventoryItems.find(item => item.id === orderToEdit.items[0].sku) || null;
    }, [orderToEdit, inventoryItems]);

    // Handlers
    const handleSaveNewSupplier = async (supplierData: Supplier) => {
        try {
            const newSupplier = await onSaveSupplier(supplierData);
            if (newSupplier) {
                notify('Nhà cung cấp', `Đã thêm nhà cung cấp: ${newSupplier.name}`, 'Kho trang phục', 'success');
            }
            setIsSupplierModalOpen(false);
        } catch (error) {
            console.error('[PurchaseOrders] Failed to save supplier:', error);
        }
    };

    const handleSaveOrderWrapper = async (order: Omit<PurchaseOrder, 'id'>) => {
        // Generate local ID for expense linking & notification
        const localId = `PO-${Date.now()}`;

        // Pass order WITHOUT id so context takes the CREATE path (not UPDATE)
        const success = await onSaveOrder(order);

        // --- AUTOMATIC EXPENSE CREATION FOR DEPOSIT ---
        if (order.deposit > 0) {
            const expenseCategory = order.orderType === 'asset' ? 'Đầu tư' : 'Vật tư';

            const newExpense: Expense = {
                id: `exp-po-${localId}`,
                date: order.orderDate,
                amount: order.deposit,
                category: expenseCategory,
                description: `Đặt cọc đơn hàng: ${order.items[0].name}... (${localId})`,
                payerId: order.buyerId,
                sourceId: localId,
                sourceType: 'PurchaseOrder',
                status: 'Đã thanh toán',
                totalAmount: order.deposit,
                paidAmount: order.deposit,
                remainingAmount: 0,
                payments: [{
                    id: `pay-po-${localId}-dep`,
                    date: order.orderDate,
                    amount: order.deposit,
                    method: 'Chuyển khoản',
                    payerId: order.buyerId,
                    notes: `Thanh toán cọc cho PO ${localId}`,
                    proofImageUrl: order.depositProofUrl
                }]
            };

            addExpense(newExpense);
        }
        // ----------------------------------------------

        notify(`[${localId}] Tạo đơn hàng`, `Đã tạo đơn hàng mới thành công.`, 'Kho trang phục', 'success', `kho-trang-phuc#orderId=${localId}`);
        setView('list');
    };

    // --- STEP 1: PAYMENT ONLY ---
    const handleReceivePaymentOnly = (updatedOrder: PurchaseOrder, inventoryDataList?: any[]) => {
        if (inventoryDataList && inventoryDataList.length > 0) {
            onReceiveSave(updatedOrder, inventoryDataList);
        } else {
            onUpdateOrder(updatedOrder);
        }
        notify(`[${updatedOrder.id}] Nhận hàng/Thanh toán`, `Cập nhật trạng thái thành công.`, 'Kho trang phục', 'success', `kho-trang-phuc#orderId=${updatedOrder.id}`);
        setOrderToReceive(null);
        setActiveTab('history');
    };

    // --- STEP 2: IMPORT TO STOCK ---
    const handleImportStock = (updatedOrder: PurchaseOrder, inventoryDataList: any[]) => {
        onReceiveSave(updatedOrder, inventoryDataList);
        // Don't close modal here - let ImportStockModal show print modal first
        // Modal will be closed when user closes the print modal or manually closes import modal
        setActiveTab('history');
    };

    const handleDeleteOrderWrapper = async (id: string) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa đơn hàng này? Tất cả dữ liệu tài chính liên quan sẽ bị xóa!')) {
            const order = purchaseOrders.find(o => o.id === id);

            // 1. Delete associated expenses
            const relatedExpenses = expenses.filter(e => e.sourceId === id && e.sourceType === 'PurchaseOrder');
            relatedExpenses.forEach(e => deleteExpense(e.id));

            // 2. Delete Order
            if (onDeleteOrder) onDeleteOrder(id);

            // 3. Clean up Storage files (deposit proof, item proof/package images)
            if (order) {
                const { deleteStorageUrls } = await import('../../../services/uploadService');
                const urls: (string | undefined)[] = [order.depositProofUrl];
                order.items?.forEach((item: any) => {
                    if (item.proofImageUrl) urls.push(item.proofImageUrl);
                    if (item.packageImageUrl) urls.push(item.packageImageUrl);
                });
                await deleteStorageUrls(urls);
            }

            notify(`[${id}] Xóa đơn hàng`, `Đã xóa đơn hàng và dữ liệu tài chính liên quan.`, 'Kho trang phục', 'warning');
        }
    };

    const handlePrintLabels = (items: InventoryItem[]) => {
        setItemsToPrint(items);
        setIsPrintModalOpen(true);
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* --- MODALS --- */}
            {isSupplierModalOpen && (
                <SupplierModal
                    isOpen={isSupplierModalOpen}
                    onClose={() => setIsSupplierModalOpen(false)}
                    onSave={handleSaveNewSupplier}
                    supplier={null}
                />
            )}

            {orderToReceive && (
                <ReceiveOrderModal
                    isOpen={!!orderToReceive}
                    onClose={() => setOrderToReceive(null)}
                    onSave={handleReceivePaymentOnly}
                    order={orderToReceive}
                />
            )}

            {orderToImport && (
                <ImportStockModal
                    isOpen={!!orderToImport}
                    onClose={() => setOrderToImport(null)}
                    onSave={handleImportStock}
                    order={orderToImport}
                    onPrintLabels={handlePrintLabels}
                />
            )}

            {orderToEdit && inventoryItemToEdit && (
                <EditReceivedOrderModal
                    isOpen={!!orderToEdit}
                    onClose={() => setOrderToEdit(null)}
                    onSave={onUpdateReceivedOrderAndItem}
                    order={orderToEdit}
                    inventoryItem={inventoryItemToEdit}
                />
            )}

            {viewOrder && (
                <PurchaseOrderDetailModal
                    isOpen={!!viewOrder}
                    onClose={() => setViewOrder(null)}
                    order={viewOrder}
                    supplier={suppliers.find(s => s.id === viewOrder.supplierId)}
                    buyerName={staffList.find(s => s.id === viewOrder.buyerId)?.name || 'Không rõ'}
                    inventoryItems={inventoryItems}
                />
            )}

            {isPrintModalOpen && (
                <BatchPrintLabelModal
                    isOpen={isPrintModalOpen}
                    onClose={() => setIsPrintModalOpen(false)}
                    initialItems={itemsToPrint}
                />
            )}

            {/* --- MAIN CONTENT --- */}
            {view === 'form' ? (
                <PurchaseOrderForm
                    suppliers={suppliers}
                    inventoryItems={inventoryItems}
                    staffList={staffList}
                    onSaveOrder={handleSaveOrderWrapper}
                    onSaveSupplier={onSaveSupplier}
                    onCancel={() => setView('list')}
                    initialItemData={initialItemData}
                />
            ) : (
                <>
                    <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                        <h3 className="text-xl font-semibold text-app-primary">Đơn đặt hàng (Purchase Orders)</h3>
                        <button
                            onClick={() => setView('form')}
                            className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors"
                        >
                            + Tạo đơn mới
                        </button>
                    </div>

                    <PurchaseOrderList
                        purchaseOrders={purchaseOrders}
                        suppliers={suppliers}
                        staffList={staffList}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        onReceive={setOrderToReceive}
                        onImport={setOrderToImport}
                        onViewDetail={setViewOrder}
                        onEdit={setOrderToEdit}
                        onDelete={handleDeleteOrderWrapper}
                    />
                </>
            )}
        </div>
    );
};

export default PurchaseOrders;
