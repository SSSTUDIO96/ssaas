
import { initialStaff } from './personnelData';
import { initialContracts } from './contractsData';
import { initialSuppliers, initialPurchaseOrders, initialInventoryItems, initialProcessingItems } from './inventoryData';
import { loadPackages as initialComboPackages } from './pricing/comboPackages';
import { initialStudioInfo, initialAccountInfo, initialGoogleDriveInfo, initialZaloApiInfo, initialGeminiApiInfo, initialGoogleMapsApiInfo } from './settingsData';
import { initialConceptShoots } from './conceptData';
import { initialExpenses } from './financialData';

import { Staff, Contract, Supplier, PurchaseOrder, InventoryItem, ProcessingItem, ComboPackage, StudioInfo, AccountInfo, GoogleDriveInfo, ZaloApiInfo, GeminiApiInfo, GoogleMapsApiInfo, ConceptShoot, Expense } from '../types';

// CẤU HÌNH CHẾ ĐỘ: 'MOCK' (Dữ liệu mẫu) hoặc 'REAL' (Database thật)
const DATA_MODE: string = 'MOCK';

// Simulate API latency for better UX testing
const API_LATENCY = 300;

// --- MOCK DATA HANDLERS (GIỮ NGUYÊN ĐỂ TEST) ---
const mockFetch = <T>(data: T): Promise<T> =>
    new Promise(resolve => setTimeout(() => resolve(JSON.parse(JSON.stringify(data))), API_LATENCY));

// --- REAL API HANDLERS (NƠI BẠN SẼ VIẾT CODE KẾT NỐI DB SAU NÀY) ---
const realFetch = async <T>(collectionName: string): Promise<T> => {
    console.warn(`Đang gọi API thật tới: ${collectionName}. Cần cấu hình Database.`);
    return [] as unknown as T; // Placeholder
};

// --- EXPORTED INITIAL DATA (Used by Context for Initial State) ---
export {
    initialStaff,
    initialContracts,
    initialSuppliers,
    initialPurchaseOrders,
    initialInventoryItems,
    initialProcessingItems
};

// --- EXPORTED FUNCTIONS ---

export const fetchStaff = (): Promise<Staff[]> => {
    if (DATA_MODE === 'REAL') return realFetch<Staff[]>('staff');
    return mockFetch(initialStaff);
};

export const fetchContracts = (): Promise<Contract[]> => {
    if (DATA_MODE === 'REAL') return realFetch<Contract[]>('contracts');
    return mockFetch(initialContracts);
};

export const fetchSuppliers = (): Promise<Supplier[]> => {
    if (DATA_MODE === 'REAL') return realFetch<Supplier[]>('suppliers');
    return mockFetch(getStorage('suppliers', initialSuppliers));
};

export const fetchPurchaseOrders = (): Promise<PurchaseOrder[]> => {
    if (DATA_MODE === 'REAL') return realFetch<PurchaseOrder[]>('purchaseOrders');
    return mockFetch(getStorage('purchase_orders', initialPurchaseOrders));
};

// --- HELPER: LOCAL STORAGE ---
const getStorage = <T>(key: string, initial: T): T => {
    if (typeof window === 'undefined') return initial;
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : initial;
};
export const saveStorage = (key: string, data: any) => {
    if (typeof window !== 'undefined') localStorage.setItem(key, JSON.stringify(data));
};

export const fetchInventoryItems = (): Promise<InventoryItem[]> => {
    // Priority: Real DB -> LocalStorage -> Mock
    if (DATA_MODE === 'REAL') return realFetch<InventoryItem[]>('inventoryItems');
    return mockFetch(getStorage('inventory_items', initialInventoryItems));
};

export const fetchProcessingItems = (): Promise<ProcessingItem[]> => {
    if (DATA_MODE === 'REAL') return realFetch<ProcessingItem[]>('processingItems');
    return mockFetch(getStorage('processing_items', initialProcessingItems));
};

export const fetchComboPackages = (): Promise<ComboPackage[]> => {
    if (DATA_MODE === 'REAL') return realFetch<ComboPackage[]>('comboPackages');
    return mockFetch(initialComboPackages());
};

// --- NEW FETCH FUNCTIONS ---
export const fetchConceptShoots = (): Promise<ConceptShoot[]> => {
    if (DATA_MODE === 'REAL') return realFetch<ConceptShoot[]>('conceptShoots');
    return mockFetch(initialConceptShoots);
};

export const fetchExpenses = (): Promise<Expense[]> => {
    if (DATA_MODE === 'REAL') return realFetch<Expense[]>('expenses');
    return mockFetch(getStorage('expenses', initialExpenses));
};

export const getInitialSettings = (): {
    studioInfo: StudioInfo,
    accountInfo: AccountInfo,
    googleDriveInfo: GoogleDriveInfo,
    zaloApiInfo: ZaloApiInfo,
    geminiApiInfo: GeminiApiInfo,
    googleMapsApiInfo: GoogleMapsApiInfo
} => {
    return {
        studioInfo: initialStudioInfo,
        accountInfo: initialAccountInfo,
        googleDriveInfo: initialGoogleDriveInfo,
        zaloApiInfo: initialZaloApiInfo,
        geminiApiInfo: initialGeminiApiInfo,
        googleMapsApiInfo: initialGoogleMapsApiInfo
    };
};
