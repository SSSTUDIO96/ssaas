/**
 * API Response Types
 * 
 * Defines proper types for all API responses to improve type safety
 * and prevent runtime errors.
 */

// ==================== COMMON TYPES ====================

/**
 * Standard API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Simple success response
 */
export interface SuccessResponse {
  success: boolean;
  message: string;
}

// ==================== AUTH TYPES ====================

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    name: string;
    username: string;
    role?: string;
    team?: string;
    title?: string;
    avatarUrl?: string;
  };
}

export interface RegisterResponse {
  token: string;
  user: {
    id: number;
    name: string;
    phone: string;
    email?: string;
  };
}

// ==================== STAFF TYPES ====================

export interface StaffResponse {
  id: number;
  name: string;
  title: string;
  team: string;
  phone: string;
  email?: string;
  salary: {
    base: number;
    allowance: number;
  };
  salaryGrade?: number;
  startDate: string;
  avatarUrl?: string;
  account?: {
    username: string;
    password: string;
    isActive: boolean;
    role?: string;
  };
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ==================== CONTRACT TYPES ====================

export interface ContractResponse {
  id: string;
  creationDate: string;
  customerId: string;
  customer?: CustomerResponse;
  saleStaffId?: number;
  saleStaff?: {
    id: number;
    name: string;
    team: string;
    avatarUrl?: string;
  };
  items: any[]; // Complex type, keep as any for now
  totalAmount: number;
  totalDiscount: number;
  finalAmount: number;
  deposit: number;
  paymentSchedule: any[];
  paymentHistory: any[];
  zaloGroupName?: string;
  zaloGroupLink?: string;
  status: string;
  feedback?: any;
  staffWorkStatus?: any;
  cachedConfig?: any;
  editHistory?: any[];
  cancellationInfo?: any;
  createdAt: string;
  updatedAt: string;
}

// ==================== CUSTOMER TYPES ====================

export interface CustomerResponse {
  id: string;
  name: string;
  phone: string;
  address?: string;
  email?: string;
  source: string;
  sourceDetail?: string;
  facebookUrl?: string;
  notes?: string;
  status: string;
  leadStatus?: string;
  rank?: string;
  totalSpent: number;
  contractCount: number;
  lastInteractionDate?: string;
  receivedDate?: string;
  contracts?: ContractResponse[];
  createdAt: string;
  updatedAt: string;
}

// ==================== INVENTORY TYPES ====================

export interface InventoryItemResponse {
  id: string;
  name: string;
  category: string;
  subCategory: string;
  variants: any[];
  details?: any;
  usageHistory?: {
    past: any[];
    future: any[];
  };
  createdAt: string;
  updatedAt: string;
}

export interface SupplierResponse {
  id: string;
  name: string;
  phone: string;
  address?: string;
  email?: string;
  suppliedItems: string[];
  purchaseChannels: string[];
  pendingCount?: number;
  purchasedCount?: number;
  canceledCount?: number;
  totalSpent?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderResponse {
  id: string;
  supplierId: string;
  supplier?: SupplierResponse;
  orderDate: string;
  buyerId: number;
  buyer?: {
    id: number;
    name: string;
  };
  items: any[];
  deposit: number;
  finalPayment?: number;
  orderType: string;
  depositProofUrl?: string;
  status: string;
  approvedBy?: number;
  approvedAt?: string;
  rejectedBy?: number;
  rejectedAt?: string;
  receiptDate?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessingItemResponse {
  id: string;
  inventoryItemId: string;
  variantId: string;
  reason: string;
  startDate: string;
  completedDate?: string;
  result?: 'success' | 'failure';
  cost?: number;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== FINANCIAL TYPES ====================

export interface ExpenseResponse {
  id: string;
  category: string;
  description: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate?: string;
  status: string;
  payments?: PaymentResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentResponse {
  id: string;
  date: string;
  amount: number;
  method: string;
  notes?: string;
  recipientId?: number;
  proofImageUrl?: string;
}

export interface FixedPaymentResponse {
  id: string;
  name: string;
  amount: number;
  frequency: string;
  startDate: string;
  endDate?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalResponse {
  id: string;
  date: string;
  amount: number;
  purpose: string;
  withdrawnBy: number;
  approvedBy?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrintPaymentResponse {
  id: string;
  contractId: string;
  amount: number;
  date: string;
  method: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BalanceAdjustmentResponse {
  id: string;
  month: string;
  amount: number;
  reason: string;
  updatedBy: string;
  updatedAt: string;
}

export interface MonthlyAdjustmentResponse {
  id: string;
  staffId: number;
  month: string;
  adjustments: any;
  createdAt: string;
  updatedAt: string;
}

// ==================== SCHEDULE TYPES ====================

export interface AdHocEventResponse {
  id: string;
  type: string;
  date: string;
  startTime?: string;
  endTime?: string;
  staffIds: number[];
  contractId?: string;
  leadId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConceptShootResponse {
  id: string;
  name: string;
  date: string;
  location?: string;
  concepts: any[];
  contractId?: string;
  leadId?: string;
  staffIds: number[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== GALLERY TYPES ====================

export interface GalleryAlbumResponse {
  id: string;
  name: string;
  contractId?: string;
  date: string;
  photos: any[];
  coverPhotoUrl?: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==================== SETTINGS TYPES ====================

export interface SettingsResponse {
  id: string;
  tenantId: string;
  studioInfo?: any;
  googleDriveInfo?: any;
  surchargeRates?: any;
  customerViewConfig?: any;
  contractConfig?: any;
  automationRules?: any[];
  salaryRules?: any;
  comboPackages?: any[];
  singleServices?: any[];
  printProducts?: any[];
  teams?: any[];
  serviceCategories?: string[];
  hiddenServiceCategories?: string[];
  personnelPolicy?: any;
  payrollSettings?: {
    paymentDay: number;
  };
  googleDriveSettings?: {
    enabled: boolean;
    accountEmail?: string;
    rootFolderId?: string;
  };
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface ApiConfigResponse {
  googleDrive: {
    enabled: boolean;
    accountEmail?: string;
    rootFolderId?: string;
  };
  zalo?: {
    enabled: boolean;
    appId?: string;
  };
  aws?: {
    enabled: boolean;
    region?: string;
  };
}

// ==================== PRODUCTS TYPES ====================

export interface ComboPackageResponse {
  id: string;
  name: string;
  category: string;
  salePrice: number;
  description?: string;
  includedServices: any[];
  includedPrints?: any[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SingleServiceResponse {
  id: string;
  name: string;
  category: string;
  price: number;
  unit?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PrintProductResponse {
  id: string;
  name: string;
  group: string;
  price: number;
  size?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==================== REQUESTS TYPES ====================

export interface LeaveRequestResponse {
  id: string;
  staffId: number;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  requestDate: string;
  approvedBy?: number;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OTRequestResponse {
  id: string;
  staffId: number;
  date: string;
  requestedMinutes: number;
  finalMinutes?: number;
  reason: string;
  status: string;
  requestDate: string;
  approvedBy?: number;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LateEarlyRequestResponse {
  id: string;
  staffId: number;
  date: string;
  type: 'late' | 'early';
  minutes: number;
  reason: string;
  status: string;
  requestDate: string;
  approvedBy?: number;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordResetRequestResponse {
  id: string;
  staffId: number;
  username: string;
  reason: string;
  status: string;
  requestDate: string;
  approvedBy?: number;
  newPassword?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== SALARY TYPES ====================

export interface SalaryCalculationResponse {
  id: string;
  staffId: number;
  month: string;
  baseSalary: number;
  productSalary: number;
  percentSalary: number;
  timeSalary: number;
  bonuses: number;
  deductions: number;
  totalSalary: number;
  status: string;
  approvedBy?: number;
  approvedAt?: string;
  paidAt?: string;
  breakdown: any;
  createdAt: string;
  updatedAt: string;
}

export interface SalaryHistoryResponse {
  staffId: number;
  calculations: SalaryCalculationResponse[];
  totalPaid: number;
  averageSalary: number;
}

export interface SalaryAdjustmentResponse {
  id: string;
  staffId: number;
  month: string;
  type: 'bonus' | 'deduction';
  amount: number;
  reason: string;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
}

// ==================== REPORTS TYPES ====================

export interface FinancialReportResponse {
  period: {
    startDate: string;
    endDate: string;
  };
  revenue: {
    total: number;
    byCategory: Record<string, number>;
    byMonth: Record<string, number>;
  };
  expenses: {
    total: number;
    byCategory: Record<string, number>;
    byMonth: Record<string, number>;
  };
  profit: {
    total: number;
    margin: number;
    byMonth: Record<string, number>;
  };
}

export interface StaffPerformanceResponse {
  staffId: number;
  staffName: string;
  team: string;
  contractsCount: number;
  totalRevenue: number;
  averageContractValue: number;
  conversionRate: number;
  customerSatisfaction: number;
}

export interface AttendanceReportResponse {
  month: string;
  staff: Array<{
    staffId: number;
    staffName: string;
    workDays: number;
    leaveDays: number;
    lateDays: number;
    otHours: number;
  }>;
}

export interface ContractStatsResponse {
  period: {
    startDate: string;
    endDate: string;
  };
  total: number;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
  averageValue: number;
  conversionRate: number;
}

export interface InventoryStatusResponse {
  totalItems: number;
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  lowStockItems: Array<{
    id: string;
    name: string;
    availableCount: number;
    minStock: number;
  }>;
}

// ==================== ADMIN TYPES ====================

export interface TenantResponse {
  id: string;
  name: string;
  subdomain: string;
  customDomain?: string;
  apiKey: string;
  databaseUrl: string;
  status: string;
  packageTier: string;
  features: string[];
  googleDriveEnabled: boolean;
  expiryDate?: string;
  lastAccessed?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PackageResponse {
  id: string;
  name: string;
  tier: string;
  price: number;
  features: string[];
  maxUsers: number;
  maxStorage: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==================== ERROR TYPES ====================

export interface ApiError {
  success: false;
  error: string;
  message: string;
  statusCode?: number;
  details?: any;
}

// ==================== TYPE GUARDS ====================

/**
 * Type guard to check if response is an error
 */
export function isApiError(response: any): response is ApiError {
  return response && response.success === false && 'error' in response;
}

/**
 * Type guard to check if response is paginated
 */
export function isPaginatedResponse<T>(response: any): response is PaginatedResponse<T> {
  return response && 'data' in response && 'pagination' in response;
}

/**
 * Type guard to check if response is wrapped
 */
export function isApiResponse<T>(response: any): response is ApiResponse<T> {
  return response && 'success' in response && 'data' in response;
}
