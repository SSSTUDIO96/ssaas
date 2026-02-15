
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { InventoryItem, Supplier, PurchaseOrder, ProcessingItem } from '../types';
import { inventoryApi, publicApi } from '../services/api';
import { handleApiError } from '../utils/apiErrorHandler';

interface InventoryContextType {
    inventoryItems: InventoryItem[];
    setInventoryItems: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
    handleSaveInventoryItem: (item: InventoryItem) => Promise<boolean>;
    handleDeleteInventoryItem: (id: string) => Promise<boolean>;

    suppliers: Supplier[];
    setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
    handleSaveSupplier: (supplier: Supplier) => Promise<Supplier | undefined>;
    handleDeleteSupplier: (id: string) => Promise<boolean>;

    purchaseOrders: PurchaseOrder[];
    setPurchaseOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
    handleSavePurchaseOrder: (order: PurchaseOrder | Omit<PurchaseOrder, 'id'>) => Promise<boolean>;
    handleUpdatePurchaseOrder: (order: PurchaseOrder) => Promise<boolean>;
    handleDeletePurchaseOrder: (id: string) => Promise<boolean>;
    approvePurchaseOrder: (id: string, approverId: number) => Promise<boolean>;
    rejectPurchaseOrder: (id: string, approverId: number, reason: string) => Promise<boolean>;
    handleReceiveSave: (order: PurchaseOrder, items: any[]) => void;
    handleUpdateReceivedOrderAndItem: (order: PurchaseOrder, item: InventoryItem) => void;

    processingItems: ProcessingItem[];
    setProcessingItems: React.Dispatch<React.SetStateAction<ProcessingItem[]>>;
    handleSendToProcessing: (item: Omit<ProcessingItem, 'id' | 'startDate'>) => void;
    handleCompleteProcessing: (id: string, result: 'success' | 'failure', details?: any) => void;

    inventoryRedirect: { target: string; itemCode?: string } | null;
    setInventoryRedirect: (val: any) => void;

    removeContractUsage: (contractId: string) => void;
    isLoading: boolean;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: ReactNode, addExpense?: any }> = ({ children, addExpense }) => {
    const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
    const [processingItems, setProcessingItems] = useState<ProcessingItem[]>([]);
    const [inventoryRedirect, setInventoryRedirect] = useState<{ target: string; itemCode?: string } | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Load all data from API on mount (always — customer-facing pages need this data)
    useEffect(() => {
        loadDataFromAPI();
    }, []);

    // Hydrate Prisma records: { id, tenantId, data: {...} } → { id, ...data }
    const hydrateRecord = <T extends { id: string }>(record: any): T => {
        if (!record) return record;
        // If record has a 'data' field that is an object, flatten it
        if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
            const { data, tenantId, ...rest } = record;
            return { ...data, ...rest } as T;
        }
        return record as T;
    };
    const hydrateList = <T extends { id: string }>(list: any[]): T[] => {
        if (!Array.isArray(list)) return [];
        return list.map(item => hydrateRecord<T>(item));
    };

    const loadDataFromAPI = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('auth_token');
            if (token) {
                // Authenticated: load everything
                const [apiItems, apiSuppliers, apiOrders] = await Promise.all([
                    inventoryApi.getAll().catch(() => []),
                    inventoryApi.getSuppliers().catch(() => []),
                    inventoryApi.getPurchaseOrders().catch(() => []),
                ]);
                setInventoryItems(hydrateList<InventoryItem>(apiItems));
                setSuppliers(hydrateList<Supplier>(apiSuppliers));
                setPurchaseOrders(hydrateList<PurchaseOrder>(apiOrders));
            } else {
                // Guest: load only public inventory (costumes)
                const result = await publicApi.getInventory().catch(() => ({ data: [] }));
                setInventoryItems(hydrateList<InventoryItem>(result.data || []));
            }
        } catch (error) {
            console.error('[InventoryContext] Failed to load from API:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Inventory Item CRUD — API only
    const handleSaveInventoryItem = async (item: InventoryItem): Promise<boolean> => {
        try {
            const exists = inventoryItems.some(i => i.id === item.id);
            if (exists) {
                const updated = await inventoryApi.update(item.id, item);
                setInventoryItems(prev => prev.map(i => i.id === item.id ? hydrateRecord<InventoryItem>(updated) : i));
            } else {
                const created = await inventoryApi.create(item);
                setInventoryItems(prev => [...prev, hydrateRecord<InventoryItem>(created)]);
            }
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'lưu sản phẩm kho', context: 'InventoryContext' });
            return false;
        }
    };

    const handleDeleteInventoryItem = async (id: string): Promise<boolean> => {
        try {
            await inventoryApi.delete(id);
            const itemToDelete = inventoryItems.find(i => i.id === id);
            setInventoryItems(prev => prev.filter(i => i.id !== id));

            if (itemToDelete) {
                setPurchaseOrders(prevPOs => {
                    const updatedPOs = prevPOs.map(po => {
                        const hasItem = po.items.some(pi => pi.name === itemToDelete.name);
                        if (hasItem) {
                            return { ...po, items: po.items.filter(pi => pi.name !== itemToDelete.name) };
                        }
                        return po;
                    });
                    return updatedPOs.filter(po => po.items.length > 0);
                });
            }
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'xóa sản phẩm kho', context: 'InventoryContext' });
            return false;
        }
    };

    // Supplier CRUD — API only
    const handleSaveSupplier = async (s: Supplier) => {
        try {
            const exists = suppliers.some(sup => sup.id === s.id);
            if (exists) {
                const updated = await inventoryApi.updateSupplier(s.id, s);
                const hydrated = hydrateRecord<Supplier>(updated);
                setSuppliers(prev => prev.map(sup => sup.id === s.id ? hydrated : sup));
                return hydrated;
            } else {
                const created = await inventoryApi.createSupplier(s);
                const hydrated = hydrateRecord<Supplier>(created);
                setSuppliers(prev => [...prev, hydrated]);
                return hydrated;
            }
        } catch (error) {
            handleApiError(error, { operation: 'lưu nhà cung cấp', context: 'InventoryContext' });
            return undefined;
        }
    };

    const handleDeleteSupplier = async (id: string): Promise<boolean> => {
        try {
            await inventoryApi.deleteSupplier(id);
            setSuppliers(prev => prev.filter(s => s.id !== id));
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'xóa nhà cung cấp', context: 'InventoryContext' });
            return false;
        }
    };

    // Purchase Order CRUD — API only
    const handleSavePurchaseOrder = async (po: Omit<PurchaseOrder, 'id'> | PurchaseOrder): Promise<boolean> => {
        try {
            if ('id' in po && po.id) {
                const updated = await inventoryApi.updatePurchaseOrder(po.id, po);
                setPurchaseOrders(prev => prev.map(p => p.id === po.id ? hydrateRecord<PurchaseOrder>(updated) : p));
            } else {
                const created = await inventoryApi.createPurchaseOrder(po);
                setPurchaseOrders(prev => [...prev, hydrateRecord<PurchaseOrder>(created)]);
            }
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'lưu đơn đặt hàng', context: 'InventoryContext' });
            return false;
        }
    };

    const handleUpdatePurchaseOrder = async (po: PurchaseOrder): Promise<boolean> => {
        try {
            const updated = await inventoryApi.updatePurchaseOrder(po.id, po);
            setPurchaseOrders(prev => prev.map(p => p.id === po.id ? hydrateRecord<PurchaseOrder>(updated) : p));
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'cập nhật đơn đặt hàng', context: 'InventoryContext' });
            return false;
        }
    };

    const handleDeletePurchaseOrder = async (id: string): Promise<boolean> => {
        try {
            await inventoryApi.deletePurchaseOrder(id);
            setPurchaseOrders(prev => prev.filter(p => p.id !== id));
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'xóa đơn đặt hàng', context: 'InventoryContext' });
            return false;
        }
    };

    const approvePurchaseOrder = async (id: string, approverId: number): Promise<boolean> => {
        try {
            const approved = await inventoryApi.approvePurchaseOrder(id, approverId);
            setPurchaseOrders(prev => prev.map(p => p.id === id ? approved : p));
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'duyệt đơn đặt hàng', context: 'InventoryContext' });
            return false;
        }
    };

    const rejectPurchaseOrder = async (id: string, approverId: number, reason: string): Promise<boolean> => {
        try {
            const rejected = await inventoryApi.rejectPurchaseOrder(id, approverId, reason);
            setPurchaseOrders(prev => prev.map(p => p.id === id ? rejected : p));
            return true;
        } catch (error) {
            handleApiError(error, { operation: 'từ chối đơn đặt hàng', context: 'InventoryContext' });
            return false;
        }
    };

    const handleReceiveSave = async (order: PurchaseOrder, items: any[]) => {
        try {
            await handleUpdatePurchaseOrder(order);
            for (const item of items) {
                await handleSaveInventoryItem(item);
            }
        } catch (error) {
            console.error('[InventoryContext] Failed to save received order:', error);
        }
    };

    const handleUpdateReceivedOrderAndItem = (order: PurchaseOrder, item: InventoryItem) => {
        handleUpdatePurchaseOrder(order);
        handleSaveInventoryItem(item);
    };

    // Processing Items — API only
    const handleSendToProcessing = async (item: any) => {
        try {
            const created = await inventoryApi.createProcessingItem(item);
            setProcessingItems(prev => [...prev, created]);
            setInventoryItems(prev => prev.map(i => {
                if (i.id === item.inventoryItemId) {
                    return { ...i, variants: i.variants.map(v => v.id === item.variantId ? { ...v, status: 'Bảo trì' } : v) };
                }
                return i;
            }));
        } catch (error) {
            console.error('[InventoryContext] Failed to send to processing:', error);
        }
    };

    const handleCompleteProcessing = async (id: string, result: 'success' | 'failure', details?: any) => {
        const procItem = processingItems.find(p => p.id === id);

        try {
            await inventoryApi.completeProcessingItem(id, result, details);
            setProcessingItems(prev => prev.filter(p => p.id !== id));

            if (procItem) {
                setInventoryItems(prev => prev.map(i => {
                    if (i.id === procItem.inventoryItemId) {
                        const newStatus = result === 'success' ? 'Sẵn sàng' : 'Loại bỏ';
                        return {
                            ...i,
                            variants: i.variants.map(v =>
                                v.id === procItem.variantId
                                    ? { ...v, status: newStatus as any, location: details?.newLocation || v.location }
                                    : v
                            )
                        };
                    }
                    return i;
                }));
            }
        } catch (error) {
            console.error('[InventoryContext] Failed to complete processing:', error);
        }
    };

    // Remove usage history linked to a contract
    const removeContractUsage = (contractId: string) => {
        setInventoryItems(prevItems => {
            return prevItems.map(item => {
                const hasPast = item.usageHistory?.past?.some(u => u.contractId === contractId);
                const hasFuture = item.usageHistory?.future?.some(u => u.contractId === contractId);

                if (!hasPast && !hasFuture) return item;

                const newVariants = item.variants.map(v => {
                    const activeFutureUsage = item.usageHistory?.future?.find(u => u.variantId === v.id && u.contractId === contractId);
                    if (activeFutureUsage && (v.status === 'Đang thuê' || v.status === 'Chờ lấy')) {
                        return { ...v, status: 'Sẵn sàng' as const };
                    }
                    return v;
                });

                return {
                    ...item,
                    variants: newVariants,
                    usageHistory: {
                        past: item.usageHistory?.past?.filter(u => u.contractId !== contractId) || [],
                        future: item.usageHistory?.future?.filter(u => u.contractId !== contractId) || []
                    }
                };
            });
        });
    };

    return (
        <InventoryContext.Provider value={{
            inventoryItems, setInventoryItems, handleSaveInventoryItem, handleDeleteInventoryItem,
            suppliers, setSuppliers, handleSaveSupplier, handleDeleteSupplier,
            purchaseOrders, setPurchaseOrders, handleSavePurchaseOrder, handleUpdatePurchaseOrder, handleDeletePurchaseOrder, approvePurchaseOrder, rejectPurchaseOrder, handleReceiveSave, handleUpdateReceivedOrderAndItem,
            processingItems, setProcessingItems, handleSendToProcessing, handleCompleteProcessing,
            inventoryRedirect, setInventoryRedirect,
            removeContractUsage,
            isLoading
        }}>
            {children}
        </InventoryContext.Provider>
    );
};

export const useInventoryContext = () => {
    const context = useContext(InventoryContext);
    if (!context) throw new Error("useInventoryContext must be used within InventoryProvider");
    return context;
};
