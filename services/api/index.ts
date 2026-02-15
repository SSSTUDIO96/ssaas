/**
 * API Service Layer
 * 
 * Provides typed API methods for all backend endpoints.
 * Handles tenant-aware requests with proper headers.
 */

import type { Staff, Contract, Customer, InventoryItem, Supplier, PurchaseOrder, Expense, ConceptShoot, ComboPackage } from '../../types';
import type {
  LoginResponse,
  RegisterResponse,
  StaffResponse,
  ContractResponse,
  CustomerResponse,
  InventoryItemResponse,
  SupplierResponse,
  PurchaseOrderResponse,
  ProcessingItemResponse,
  ExpenseResponse,
  FixedPaymentResponse,
  WithdrawalResponse,
  PrintPaymentResponse,
  BalanceAdjustmentResponse,
  MonthlyAdjustmentResponse,
  AdHocEventResponse,
  ConceptShootResponse,
  GalleryAlbumResponse,
  SettingsResponse,
  ApiConfigResponse,
  ComboPackageResponse,
  SingleServiceResponse,
  PrintProductResponse,
  LeaveRequestResponse,
  OTRequestResponse,
  LateEarlyRequestResponse,
  PasswordResetRequestResponse,
  SalaryCalculationResponse,
  SalaryHistoryResponse,
  SalaryAdjustmentResponse,
  FinancialReportResponse,
  StaffPerformanceResponse,
  AttendanceReportResponse,
  ContractStatsResponse,
  InventoryStatusResponse,
  TenantResponse,
  PackageResponse,
  SuccessResponse,
  isApiError
} from '../../types/api.types';
import { withDeduplication } from '../../utils/requestDeduplication';

// API Base URL from environment — auto-detect production
const getApiBaseUrl = (): string => {
  // 1. Explicit env var takes priority
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // 2. Auto-detect production (Vercel) → use Railway backend
  if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost')) {
    return 'https://ssapp-production.up.railway.app/api';
  }
  // 3. Local development fallback
  return 'http://localhost:3001/api';
};
const API_BASE_URL = getApiBaseUrl();

// API Configuration
const API_TIMEOUT = 30000; // 30 seconds
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// ==================== HELPER FUNCTIONS ====================

/**
 * Sleep utility for retry delays
 */
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Retry wrapper for API calls
 */
const withRetry = async <T>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES
): Promise<T> => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      // Don't retry on client errors (4xx)
      if (error.message?.includes('400') ||
        error.message?.includes('401') ||
        error.message?.includes('403') ||
        error.message?.includes('404')) {
        throw error;
      }

      // Last attempt, throw error
      if (i === retries - 1) {
        throw error;
      }

      // Wait before retry with exponential backoff
      await sleep(RETRY_DELAY * (i + 1));
      console.log(`[API] Retry attempt ${i + 1}/${retries}`);
    }
  }
  throw new Error('Max retries exceeded');
};

/**
 * Get tenant-specific headers
 */
const getHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  // Add auth token
  const token = localStorage.getItem('auth_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Add API key for custom domains (if needed)
  const apiKey = localStorage.getItem('tenant_api_key');
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }

  return headers;
};

/**
 * Generic API call wrapper with error handling, timeout, and retry
 */
const apiCall = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  return withRetry(async () => {
    const url = `${API_BASE_URL}${endpoint}`;

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...getHeaders(),
          ...options.headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json().catch(() => ({
          error: 'Network error',
          message: `HTTP ${response.status}: ${response.statusText}`
        }));
        const errorMsg = error.message || error.error || 'API Error';
        const details = error.details ? `: ${error.details}` : '';
        console.error(`[API] Error ${endpoint}:`, error);
        throw new Error(`${errorMsg}${details}`);
      }

      const data = await response.json();

      // Handle paginated responses - extract data array if present
      if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
        return data.data as T;
      }

      return data;
    } catch (error: any) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new Error('Request timeout - please try again');
      }

      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  });
};

/**
 * HTTP methods with request deduplication
 */
const api = {
  get: <T>(endpoint: string) =>
    withDeduplication('GET', endpoint, () => apiCall<T>(endpoint, { method: 'GET' })),

  post: <T>(endpoint: string, data: any) =>
    withDeduplication('POST', endpoint, () =>
      apiCall<T>(endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
      }), data),

  put: <T>(endpoint: string, data: any) =>
    withDeduplication('PUT', endpoint, () =>
      apiCall<T>(endpoint, {
        method: 'PUT',
        body: JSON.stringify(data),
      }), data),

  delete: <T>(endpoint: string) =>
    withDeduplication('DELETE', endpoint, () =>
      apiCall<T>(endpoint, { method: 'DELETE' })),
};

// ==================== AUTH API ====================

export const authApi = {
  login: (username: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { username, password }),

  register: (data: { name: string; phone: string; password: string; email?: string }) =>
    api.post<RegisterResponse>('/auth/register', data),

  getProfile: () =>
    api.get<StaffResponse>('/auth/profile'),

  changePassword: (oldPassword: string, newPassword: string) =>
    api.post<SuccessResponse>('/auth/change-password', { oldPassword, newPassword }),
};

// ==================== STAFF API ====================

export const staffApi = {
  getAll: () =>
    api.get<StaffResponse[]>('/staff'),

  getById: (id: number) =>
    api.get<StaffResponse>(`/staff/${id}`),

  create: (data: Partial<Staff>) =>
    api.post<StaffResponse>('/staff', data),

  update: (id: number, data: Partial<Staff>) =>
    api.put<StaffResponse>(`/staff/${id}`, data),

  archive: (id: number) =>
    api.delete<SuccessResponse>(`/staff/${id}`),

  restore: (id: number) =>
    api.post<StaffResponse>(`/staff/${id}/restore`, {}),

  resetPassword: (id: number, newPassword: string) =>
    api.post<SuccessResponse>(`/staff/${id}/reset-password`, { newPassword }),
};

// ==================== CONTRACTS API ====================

export const contractsApi = {
  getAll: (filters?: any) =>
    api.get<ContractResponse[]>('/contracts'),

  getById: (id: string) =>
    api.get<ContractResponse>(`/contracts/${id}`),

  create: (data: Partial<Contract>) =>
    api.post<ContractResponse>('/contracts', data),

  update: (id: string, data: Partial<Contract>) =>
    api.put<ContractResponse>(`/contracts/${id}`, data),

  delete: (id: string) =>
    api.delete<SuccessResponse>(`/contracts/${id}`),

  addPayment: (id: string, payment: any) =>
    api.post<ContractResponse>(`/contracts/${id}/payments`, payment),

  cancel: (id: string, reason: string) =>
    api.post<ContractResponse>(`/contracts/${id}/cancel`, { reason }),

  complete: (id: string) =>
    api.post<ContractResponse>(`/contracts/${id}/complete`, {}),
};

// ==================== CUSTOMERS API ====================

export const customersApi = {
  getAll: () =>
    api.get<CustomerResponse[]>('/customers'),

  getById: (id: string) =>
    api.get<CustomerResponse>(`/customers/${id}`),

  create: (data: Partial<Customer>) =>
    api.post<CustomerResponse>('/customers', data),

  update: (id: string, data: Partial<Customer>) =>
    api.put<CustomerResponse>(`/customers/${id}`, data),
};

// ==================== INVENTORY API ====================

export const inventoryApi = {
  getAll: () =>
    api.get<InventoryItemResponse[]>('/inventory'),

  getById: (id: string) =>
    api.get<InventoryItemResponse>(`/inventory/${id}`),

  create: (data: Partial<InventoryItem>) =>
    api.post<InventoryItemResponse>('/inventory', data),

  update: (id: string, data: Partial<InventoryItem>) =>
    api.put<InventoryItemResponse>(`/inventory/${id}`, data),

  delete: (id: string) =>
    api.delete<SuccessResponse>(`/inventory/${id}`),

  // Suppliers
  getSuppliers: () =>
    api.get<SupplierResponse[]>('/inventory/suppliers'),

  createSupplier: (data: Partial<Supplier>) =>
    api.post<SupplierResponse>('/inventory/suppliers', data),

  updateSupplier: (id: string, data: Partial<Supplier>) =>
    api.put<SupplierResponse>(`/inventory/suppliers/${id}`, data),

  deleteSupplier: (id: string) =>
    api.delete<SuccessResponse>(`/inventory/suppliers/${id}`),

  // Purchase Orders
  getPurchaseOrders: () =>
    api.get<PurchaseOrderResponse[]>('/inventory/purchase-orders'),

  createPurchaseOrder: (data: Partial<PurchaseOrder>) =>
    api.post<PurchaseOrderResponse>('/inventory/purchase-orders', data),

  updatePurchaseOrder: (id: string, data: Partial<PurchaseOrder>) =>
    api.put<PurchaseOrderResponse>(`/inventory/purchase-orders/${id}`, data),

  deletePurchaseOrder: (id: string) =>
    api.delete<SuccessResponse>(`/inventory/purchase-orders/${id}`),

  approvePurchaseOrder: (id: string, approverId: number) =>
    api.post<PurchaseOrderResponse>(`/inventory/purchase-orders/${id}/approve`, { approverId }),

  rejectPurchaseOrder: (id: string, approverId: number, reason: string) =>
    api.post<PurchaseOrderResponse>(`/inventory/purchase-orders/${id}/reject`, { approverId, reason }),

  // Processing Items
  getProcessingItems: () =>
    api.get<ProcessingItemResponse[]>('/inventory/processing'),

  createProcessingItem: (data: any) =>
    api.post<ProcessingItemResponse>('/inventory/processing', data),

  updateProcessingItem: (id: string, data: any) =>
    api.put<ProcessingItemResponse>(`/inventory/processing/${id}`, data),

  deleteProcessingItem: (id: string) =>
    api.delete<SuccessResponse>(`/inventory/processing/${id}`),

  completeProcessingItem: (id: string, result: 'success' | 'failure', details?: any) =>
    api.put<ProcessingItemResponse>(`/inventory/processing/${id}/complete`, { result, details }),
};

// ==================== FINANCIAL API ====================

export const financialApi = {
  getExpenses: () =>
    api.get<ExpenseResponse[]>('/financial/expenses'),

  createExpense: (data: Partial<Expense>) =>
    api.post<ExpenseResponse>('/financial/expenses', data),

  updateExpense: (id: string, data: Partial<Expense>) =>
    api.put<ExpenseResponse>(`/financial/expenses/${id}`, data),

  deleteExpense: (id: string) =>
    api.delete<SuccessResponse>(`/financial/expenses/${id}`),

  addExpensePayment: (id: string, payment: any) =>
    api.post<ExpenseResponse>(`/financial/expenses/${id}/payments`, payment),

  // Fixed Payments
  getFixedPayments: () =>
    api.get<FixedPaymentResponse[]>('/financial/fixed-payments'),

  createFixedPayment: (data: any) =>
    api.post<FixedPaymentResponse>('/financial/fixed-payments', data),

  updateFixedPayment: (id: string, data: any) =>
    api.put<FixedPaymentResponse>(`/financial/fixed-payments/${id}`, data),

  deleteFixedPayment: (id: string) =>
    api.delete<SuccessResponse>(`/financial/fixed-payments/${id}`),

  // Withdrawals
  getWithdrawals: () =>
    api.get<WithdrawalResponse[]>('/financial/withdrawals'),

  createWithdrawal: (data: any) =>
    api.post<WithdrawalResponse>('/financial/withdrawals', data),

  updateWithdrawal: (id: string, data: any) =>
    api.put<WithdrawalResponse>(`/financial/withdrawals/${id}`, data),

  deleteWithdrawal: (id: string) =>
    api.delete<SuccessResponse>(`/financial/withdrawals/${id}`),

  // Print Payments
  getPrintPayments: () =>
    api.get<PrintPaymentResponse[]>('/financial/print-payments'),

  createPrintPayment: (data: any) =>
    api.post<PrintPaymentResponse>('/financial/print-payments', data),

  // Balance Adjustments
  getBalanceAdjustments: () =>
    api.get<BalanceAdjustmentResponse[]>('/financial/balance-adjustments'),

  createBalanceAdjustment: (data: any) =>
    api.post<BalanceAdjustmentResponse>('/financial/balance-adjustments', data),

  // Monthly Adjustments
  getMonthlyAdjustments: () =>
    api.get<MonthlyAdjustmentResponse[]>('/financial/monthly-adjustments'),

  createMonthlyAdjustment: (data: any) =>
    api.post<MonthlyAdjustmentResponse>('/financial/monthly-adjustments', data),

  // Manual Bonus/Penalties
  getManualBonusPenalties: () =>
    api.get<any[]>('/financial/manual-bonus-penalties'),

  createManualBonusPenalty: (data: any) =>
    api.post<any>('/financial/manual-bonus-penalties', data),

  deleteManualBonusPenalty: (id: string) =>
    api.delete<any>(`/financial/manual-bonus-penalties/${id}`),
};

// ==================== SCHEDULE API ====================

export const scheduleApi = {
  getEvents: (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return api.get<AdHocEventResponse[]>(`/schedule/events?${params.toString()}`);
  },

  createEvent: (data: any) =>
    api.post<AdHocEventResponse>('/schedule/events', data),

  updateEvent: (id: string, data: any) =>
    api.put<AdHocEventResponse>(`/schedule/events/${id}`, data),

  deleteEvent: (id: string) =>
    api.delete<SuccessResponse>(`/schedule/events/${id}`),

  // Concept Shoots
  getConceptShoots: () =>
    api.get<ConceptShootResponse[]>('/schedule/concept-shoots'),

  createConceptShoot: (data: Partial<ConceptShoot>) =>
    api.post<ConceptShootResponse>('/schedule/concept-shoots', data),

  updateConceptShoot: (id: string, data: Partial<ConceptShoot>) =>
    api.put<ConceptShootResponse>(`/schedule/concept-shoots/${id}`, data),

  deleteConceptShoot: (id: string) =>
    api.delete<SuccessResponse>(`/schedule/concept-shoots/${id}`),
};

// ==================== GALLERY API ====================

export const galleryApi = {
  getAlbums: async (): Promise<any[]> => {
    const rows = await api.get<any[]>('/gallery/albums');
    // Backend returns DB rows: {id, tenantId, data: {album_json}, createdAt}
    // Extract the nested 'data' field which contains the actual album object
    return (rows || []).map((row: any) => {
      if (row && typeof row.data === 'object' && row.data !== null) {
        return { ...row.data, _dbId: row.id, _createdAt: row.createdAt };
      }
      return row; // Fallback: row is already flat
    });
  },

  createAlbum: async (data: any): Promise<any> => {
    const row = await api.post<any>('/gallery/albums', data);
    // Backend returns DB row: {id, tenantId, data: {album_json}, createdAt}
    if (row && typeof row.data === 'object' && row.data !== null) {
      return { ...row.data, _dbId: row.id, _createdAt: row.createdAt };
    }
    return row; // Fallback
  },

  updateAlbum: async (id: string, data: any): Promise<any> => {
    const row = await api.put<any>(`/gallery/albums/${id}`, data);
    if (row && typeof row.data === 'object' && row.data !== null) {
      return { ...row.data, _dbId: row.id, _createdAt: row.createdAt };
    }
    return row;
  },

  deleteAlbum: (id: string) =>
    api.delete<SuccessResponse>(`/gallery/albums/${id}`),
};

// ==================== SETTINGS API ====================

export const settingsApi = {
  get: () =>
    api.get<SettingsResponse>('/settings'),

  update: (data: any) =>
    api.put<SettingsResponse>('/settings', data),

  getApiConfig: () =>
    api.get<ApiConfigResponse>('/settings/api-config'),
};

// ==================== PRODUCTS API ====================

export const productsApi = {
  getComboPackages: () =>
    api.get<ComboPackageResponse[]>('/products/combo-packages'),

  getSingleServices: () =>
    api.get<SingleServiceResponse[]>('/products/single-services'),

  getPrintProducts: () =>
    api.get<PrintProductResponse[]>('/products/print-products'),

  updateComboPackages: (data: ComboPackage[]) =>
    api.put<ComboPackageResponse[]>('/products/combo-packages', data),

  updateSingleServices: (data: any[]) =>
    api.put<SingleServiceResponse[]>('/products/single-services', data),

  updatePrintProducts: (data: any[]) =>
    api.put<PrintProductResponse[]>('/products/print-products', data),
};

// ==================== REQUESTS API ====================

export const requestsApi = {
  // Leave Requests
  getLeaveRequests: () =>
    api.get<LeaveRequestResponse[]>('/requests/leave-requests'),

  createLeaveRequest: (data: any) =>
    api.post<LeaveRequestResponse>('/requests/leave-requests', data),

  approveLeaveRequest: (id: string, approverId: number) =>
    api.post<LeaveRequestResponse>(`/requests/leave-requests/${id}/approve`, { approverId }),

  rejectLeaveRequest: (id: string, approverId: number, reason: string) =>
    api.post<LeaveRequestResponse>(`/requests/leave-requests/${id}/reject`, { approverId, reason }),

  // OT Requests
  getOTRequests: () =>
    api.get<OTRequestResponse[]>('/requests/ot-requests'),

  createOTRequest: (data: any) =>
    api.post<OTRequestResponse>('/requests/ot-requests', data),

  approveOTRequest: (id: string, approverId: number, minutes: number) =>
    api.post<OTRequestResponse>(`/requests/ot-requests/${id}/approve`, { approverId, minutes }),

  rejectOTRequest: (id: string, approverId: number, reason: string) =>
    api.post<OTRequestResponse>(`/requests/ot-requests/${id}/reject`, { approverId, reason }),

  // Late/Early Requests
  getLateEarlyRequests: () =>
    api.get<LateEarlyRequestResponse[]>('/requests/late-early-requests'),

  createLateEarlyRequest: (data: any) =>
    api.post<LateEarlyRequestResponse>('/requests/late-early-requests', data),

  approveLateEarlyRequest: (id: string, approverId: number) =>
    api.put<LateEarlyRequestResponse>(`/requests/late-early-requests/${id}/approve`, { approverId }),

  rejectLateEarlyRequest: (id: string, approverId: number, reason: string) =>
    api.put<LateEarlyRequestResponse>(`/requests/late-early-requests/${id}/reject`, { approverId, reason }),
};

// ==================== ADMIN API (Super Admin Only) ====================

export const adminApi = {
  getTenants: () =>
    api.get<TenantResponse[]>('/admin/tenants'),

  createTenant: (data: any) =>
    api.post<TenantResponse>('/admin/tenants', data),

  updateTenant: (id: string, data: any) =>
    api.put<TenantResponse>(`/admin/tenants/${id}`, data),

  deleteTenant: (id: string) =>
    api.delete<SuccessResponse>(`/admin/tenants/${id}`),

  getPackages: () =>
    api.get<PackageResponse[]>('/admin/packages'),

  updatePackage: (id: string, data: any) =>
    api.put<PackageResponse>(`/admin/packages/${id}`, data),
};

// ==================== SALARY API ====================

export const salaryApi = {
  // Salary Calculations
  getCalculations: (month: string) =>
    api.get<SalaryCalculationResponse[]>(`/salary/calculations?month=${month}`),

  calculateMonth: (month: string) =>
    api.post<SalaryCalculationResponse[]>('/salary/calculate', { month }),

  getCalculationById: (id: string) =>
    api.get<SalaryCalculationResponse>(`/salary/calculations/${id}`),

  // Approval
  approve: (id: string, approverId: number) =>
    api.post<SalaryCalculationResponse>(`/salary/calculations/${id}/approve`, { approverId }),

  reject: (id: string, approverId: number, reason: string) =>
    api.post<SalaryCalculationResponse>(`/salary/calculations/${id}/reject`, { approverId, reason }),

  // Payment
  markAsPaid: (id: string, paymentDetails?: any) =>
    api.post<SalaryCalculationResponse>(`/salary/calculations/${id}/mark-paid`, paymentDetails || {}),

  // History
  getHistory: (staffId: number, startMonth?: string, endMonth?: string) => {
    const params = new URLSearchParams();
    if (startMonth) params.append('startMonth', startMonth);
    if (endMonth) params.append('endMonth', endMonth);
    return api.get<SalaryHistoryResponse>(`/salary/history/${staffId}?${params.toString()}`);
  },

  // Adjustments
  createAdjustment: (data: any) =>
    api.post<SalaryAdjustmentResponse>('/salary/adjustments', data),

  getAdjustments: (month: string) =>
    api.get<SalaryAdjustmentResponse[]>(`/salary/adjustments?month=${month}`),
};

// ==================== REPORTS API ====================

export const reportsApi = {
  // Financial Reports
  getFinancialSummary: (startDate: string, endDate: string) =>
    api.get<FinancialReportResponse>(`/reports/financial?startDate=${startDate}&endDate=${endDate}`),

  getRevenueReport: (startDate: string, endDate: string) =>
    api.get<FinancialReportResponse>(`/reports/revenue?startDate=${startDate}&endDate=${endDate}`),

  getExpenseReport: (startDate: string, endDate: string) =>
    api.get<FinancialReportResponse>(`/reports/expenses?startDate=${startDate}&endDate=${endDate}`),

  // Staff Reports
  getStaffPerformance: (month: string) =>
    api.get<StaffPerformanceResponse[]>(`/reports/staff-performance?month=${month}`),

  getAttendanceReport: (month: string) =>
    api.get<AttendanceReportResponse>(`/reports/attendance?month=${month}`),

  // Contract Reports
  getContractStats: (startDate: string, endDate: string) =>
    api.get<ContractStatsResponse>(`/reports/contracts?startDate=${startDate}&endDate=${endDate}`),

  // Inventory Reports
  getInventoryStatus: () =>
    api.get<InventoryStatusResponse>('/reports/inventory-status'),

  getLowStockItems: () =>
    api.get<InventoryStatusResponse['lowStockItems']>('/reports/low-stock'),
};

// ==================== PUBLIC API (No Auth Required) ====================

/**
 * Public API endpoints for customer-facing pages.
 * These call /api/public/* which doesn't require authentication.
 */
export const publicApi = {
  getSettings: async () => {
    const res = await fetch(`${API_BASE_URL}/public/settings`);
    if (!res.ok) return {};
    return res.json();
  },
  getInventory: async () => {
    const res = await fetch(`${API_BASE_URL}/public/inventory`);
    if (!res.ok) return { data: [] };
    return res.json();
  },
  getGalleryAlbums: async () => {
    const res = await fetch(`${API_BASE_URL}/public/gallery/albums`);
    if (!res.ok) return { data: [] };
    return res.json();
  },
  getConcepts: async () => {
    const res = await fetch(`${API_BASE_URL}/public/concepts`);
    if (!res.ok) return { data: [] };
    return res.json();
  },
  getStaff: async () => {
    const res = await fetch(`${API_BASE_URL}/public/staff`);
    if (!res.ok) return { data: [] };
    return res.json();
  },
};

// ==================== EXPORT ====================

export {
  api,
  API_BASE_URL,
  getHeaders,
};
