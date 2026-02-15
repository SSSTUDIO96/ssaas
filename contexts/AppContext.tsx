import React, { ReactNode } from 'react';
import { SettingsProvider, useSettingsContext } from './SettingsContext';
import { PersonnelProvider, usePersonnelContext } from './PersonnelContext';
import { FinancialProvider, useFinancialContext } from './FinancialContext';
import { InventoryProvider, useInventoryContext } from './InventoryContext';
import { ContractProvider, useContractContext } from './ContractContext';
import { NotificationProvider, useNotification } from './NotificationContext';
import { CostumeReturnPayload, Contract, Staff } from '../types';

// Wrapper Component to combine providers
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    return (
        <SettingsProvider>
            <PersonnelProvider>
                <FinancialProvider>
                    <ContractProvider>
                        <InventoryProvider>
                            <NotificationProvider>
                                {children}
                            </NotificationProvider>
                        </InventoryProvider>
                    </ContractProvider>
                </FinancialProvider>
            </PersonnelProvider>
        </SettingsProvider>
    );
};

// --- EXPORTED HOOKS (Aggregation for Backward Compatibility) ---

export const useNotifications = () => useNotification(); // Export as useNotifications (plural) or just useNotification

export const useSettings = () => useSettingsContext();

export const usePersonnel = () => usePersonnelContext();

export const useInventory = () => {
    const inv = useInventoryContext();
    const fin = useFinancialContext(); // Access addExpense for processing

    // Inject cross-context logic if needed
    // Example: When processing completes, it might add an expense.
    // The original `handleCompleteProcessing` inside InventoryContext can take details, 
    // but the actual `addExpense` call should happen here or be passed down.

    // We can wrap the original handler to add expense side-effect
    const handleCompleteProcessingWithExpense = (id: string, result: 'success' | 'failure', details?: any) => {
        inv.handleCompleteProcessing(id, result, details);
        if (details?.actualCost > 0) {
            fin.addExpense({
                date: new Date().toISOString(),
                amount: details.actualCost,
                category: 'Sửa chữa',
                description: `Chi phí xử lý kho`,
                payerId: 999,
                status: 'Đã thanh toán',
                totalAmount: details.actualCost,
                paidAmount: details.actualCost,
                remainingAmount: 0,
                sourceType: 'Manual'
            });
        }
    };

    return { ...inv, handleCompleteProcessing: handleCompleteProcessingWithExpense };
};

export const useContracts = () => {
    const contractCtx = useContractContext();
    const financeCtx = useFinancialContext();
    const personnelCtx = usePersonnelContext(); // For approval requests
    const invCtx = useInventoryContext(); // For inventory updates on return

    // --- COMPLEX LOGIC MIGRATION: Handle Costume Return ---
    // This logic needs access to Contracts (state) and Inventory (update items).
    // We recreate the handler here by composing contexts.
    const handleCostumeReturn = (contractId: string, dayKey: string, payload: CostumeReturnPayload, user: Staff | null): Contract | null => {
        const contracts = contractCtx.contracts;
        const setContracts = contractCtx.setContracts;
        const setInventoryItems = invCtx.setInventoryItems;

        // ... (Logic Copy from original AppContext or moved to a utility/hook) ...
        // Simplified Logic Implementation for refactor demonstration:

        let updatedContract: Contract | null = null;
        setContracts(prev => {
            const index = prev.findIndex(c => c.id === contractId);
            if (index === -1) return prev;

            const contract = JSON.parse(JSON.stringify(prev[index])); // Deep clone
            const mainItem = contract.items.find((i: any) => i.type === 'Gói Combo');
            if (!mainItem || !mainItem.studioWeddingDetails) return prev;

            const dayDetails = (mainItem.studioWeddingDetails as any)[dayKey];

            payload.decisions.forEach(decision => {
                let targetList = decision.groupKey === 'extraRentals'
                    ? dayDetails.costumes.extraRentals
                    : dayDetails.costumes[decision.groupKey]?.items;

                if (targetList && targetList[decision.itemInstanceIndex]) {
                    const itemToUpdate = targetList[decision.itemInstanceIndex];
                    if (!itemToUpdate.returnLog) itemToUpdate.returnLog = [];

                    const newDecisionData = { ...decision.decisionData, decisionId: `dec-${Date.now()}`, resolved: true }; // Simplified
                    itemToUpdate.returnLog.push(newDecisionData);

                    // Status Update
                    if (newDecisionData.condition === 'nguyen-ven') itemToUpdate.status = 'Đã trả';
                    else if (newDecisionData.condition === 'ban-nhe') itemToUpdate.status = 'Đã trả (Bẩn)';
                    else if (newDecisionData.condition === 'hu-hong') itemToUpdate.status = 'Đã trả (Hỏng)';
                    else if (newDecisionData.condition === 'mat') itemToUpdate.status = 'Đã trả (Mất)';
                    else if (newDecisionData.condition === 'thieu') {
                        if (newDecisionData.action === 'compensate') itemToUpdate.status = 'Đã trả (Thiếu-Đền)';
                        else itemToUpdate.status = 'Thiếu chờ trả bù';
                    }

                    // Inventory Sync
                    setInventoryItems(invList => invList.map(inv => {
                        if (inv.id === decision.inventoryItemId) {
                            return {
                                ...inv,
                                variants: inv.variants.map(v => v.id === decision.variantId ? { ...v, status: newDecisionData.condition === 'nguyen-ven' ? 'Sẵn sàng' : (newDecisionData.condition === 'mat' ? 'Loại bỏ' : 'Bảo trì'), location: newDecisionData.newLocation || v.location } : v)
                            }
                        }
                        return inv;
                    }));
                }
            });

            contract.editHistory.push({
                date: new Date().toISOString(), user: user?.name || 'System', team: 'Lễ Tân',
                field: `Trả đồ (${dayKey})`, oldValue: '...', newValue: `Xử lý ${payload.decisions.length} món`
            });

            updatedContract = contract;
            return [...prev.slice(0, index), contract, ...prev.slice(index + 1)];
        });

        return updatedContract;
    };

    // Aggregate everything for the consuming components
    return {
        ...contractCtx,
        ...financeCtx, // Expenses, Payments, Withdrawals
        ...personnelCtx, // Leaves, OT, Password requests (originally in useContracts, now mapped)
        handleCostumeReturn, // The composed function
        // Re-map explicit financial functions if names collide or need specific logic
        // e.g. cancelContract might need to touch FinanceContext too
        cancelContract: (id: string, reason: string, refund: number, comp: number, isFull: boolean, user: any) => {
            contractCtx.setContracts(prev => prev.map(c => c.id === id ? { ...c, status: 'Đã hủy', cancellationInfo: { reason, refundAmount: refund, compensationAmount: comp, isFullRefund: isFull, cancelledDate: new Date().toISOString() } } : c));
            // Add refund expense logic if needed here using financeCtx.addExpense
        }
    };
};
