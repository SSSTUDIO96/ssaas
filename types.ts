
export type Page = string;
export type Team = string;
export type Title = 'Nhân viên' | 'Leader' | 'Phó giám đốc' | 'Giám Đốc' | 'Freelancer' | 'Học viên' | 'Administrator' | 'Khách hàng';

export type TeamSalaryMode = 'fixed' | 'product_ranked' | 'product_flat' | 'commission' | 'allowance' | 'time' | 'product' | 'percent';

export interface TitleSalaryConfig {
    salaryModes: TeamSalaryMode[];   // Modes for this title in this team
    hasBaseSalary?: boolean;
    hasRankedProduct?: boolean;
    hasAllowance?: boolean;
}

export interface TeamConfig {
    id: string;
    name: string;
    salaryModes: TeamSalaryMode[];
    isSystem?: boolean;
    config?: TeamSalaryConfig;
    hasBaseSalary?: boolean;
    hasRankedProduct?: boolean;
    // Per-title salary config: title → TitleSalaryConfig
    titleConfigs?: Record<string, TitleSalaryConfig>;
}

export interface TeamSalaryConfig {
    percentBasis?: ('total_contract' | 'combo_price' | 'incurred_costume' | 'incurred_print')[];
    productUnit?: ('concept' | 'edited_photo' | 'shoot_day' | 'makeup_face')[];
}

export type ComboCategory = string;
export type ItemCategory = 'Trang phục' | 'Phụ kiện' | 'Đạo cụ' | 'Thiết bị' | 'Vật tư' | 'Khác';
export type OnlineChannel = 'Facebook' | 'Zalo' | 'Tiktok' | 'Shopee' | 'Taobao';
export type Salutation = 'Anh' | 'Chị' | 'Em' | 'Ông' | 'Bà' | 'Cô' | 'Chú' | 'Bạn';
export type CustomerSource = 'Trực tiếp' | 'Khách cũ giới thiệu' | 'Facebook' | 'Zalo' | 'Tiktok' | 'Website' | 'Khác';
export type ConceptStyle = 'Hàn Quốc' | 'Châu Âu' | 'Vintage' | 'Tối giản' | 'Cổ trang' | 'Nàng thơ' | 'Sexy' | 'Cá tính' | 'Trong trẻo' | 'Phông trơn' | 'Layout Makeup' | 'Khác';
export type LeadProcessStatus = 'New' | 'Processing' | 'Converted' | 'Cancelled';
export type ProductProgressStatus =
    | 'Chưa chụp'
    | 'Đã chụp (Chờ gửi ảnh gốc)'
    | 'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)'
    | 'Đã chọn ảnh sửa (Chờ sửa)'
    | 'Đã sửa (Chờ kiểm tra)'
    | 'Sửa OK (Hoàn tất)'
    | 'Sửa OK (Chờ chọn, gửi in)'
    | 'Đã chọn ảnh in (Chờ in)'
    | 'Đã gửi in (Chờ kiểm tra)'
    | 'Đã nhận ảnh in (Chờ bàn giao)'
    | 'Bàn giao hoàn tất';
export type ContractServiceItemType = 'Gói Combo' | 'Dịch vụ lẻ' | 'Sản phẩm ảnh';
export type ServiceCategory = 'Makeup' | 'Chụp ảnh' | 'Sửa ảnh' | 'Thuê đồ';
export type PrintProductGroup = string;
export type InventoryItemStatus = 'Sẵn sàng' | 'Đang thuê' | 'Chờ lấy' | 'Bảo trì' | 'Loại bỏ' | 'Chờ trả bù';
export type CostumeGroupStatus = 'Chưa chuẩn bị' | 'Đã chuẩn bị' | 'Đã lấy' | 'Đã lấy một phần' | 'Đã trả' | 'Trả trễ' | 'Thiếu chờ trả bù' | 'Đã trả (Mất)' | 'Đã trả (Hỏng)' | 'Đã trả (Bẩn)' | 'Đã trả (Thiếu-Đền)';
export type ReturnStatus = 'Chưa trả' | 'Đã trả' | 'Trả trễ' | 'Chờ trả bù' | undefined;
export type CostumeRoleKey = 'bride' | 'groom' | 'groomsmen' | 'bridesmaids';
export type ProcessingReason = 'Giặt ủi' | 'Sửa chữa' | 'Bảo trì khác';
export type AdHocEventType = 'Khách hàng tham khảo' | 'Cô dâu chú rể qua thử đồ' | 'Đi du lịch' | 'Đi học' | 'Off Team' | 'Khác';
export type LeaveType = 'Nghỉ Phép' | 'Nghỉ không lương' | 'Nghỉ Ốm hưởng bảo hiểm';
export type ExpenseCategory = 'Ăn uống' | 'Giải trí' | 'Vận chuyển' | 'Sửa chữa' | 'Marketing' | 'Quà tặng' | 'Vật tư' | 'Đầu tư' | 'Thuê ngoài' | 'Khác' | 'Lương' | 'Chi phí cố định' | 'In ấn' | 'Hoàn tiền' | 'Chụp mẫu' | 'Nhập hàng (PO)' | 'Thiết bị' | 'Quỹ Lương' | 'Doanh thu Hợp đồng' | 'Chi Mua hàng (PO)';
export type CostumeReturnCondition = 'nguyen-ven' | 'ban-nhe' | 'hu-hong' | 'mat' | 'thieu';

// Product View Types
export interface PhotoSelectionHistory {
    timestamp: string;
    selectedCodes: string[];
    missingCodes: string[];
    status: 'PASS' | 'NOT_PASS';
    method: 'manual_click' | 'smart_input';
    user: string;
    sourcePath?: string;
    destPath?: string;
}

export interface PhotoSelection {
    id: string;
    name: string;
    url: string;
    notes?: string;
    downloadUrl?: string;
}

export interface PrintSelection {
    productId: string; // The ID of the product in the contract (e.g. from includedPrints)
    photoIds: string[]; // List of photo IDs selected for this product
    copies?: number; // Default 1
}

export interface ContractConfig {
    companyName: string;
    companyAddress: string;
    companyPhone: string;
    companyEmail: string;
    representative: string;
    representativeRole: string;
    slogan: string;
    terms: string; // Điều khoản chung (HTML/Text)
}

export interface KPITier {
    threshold: number;
    amount: number;
}
// ... (rest of the file remains unchanged, just keep existing interfaces)
export interface PenaltyRule {
    id: string;
    content: string;
    amount: number;
}

export interface StaffRankConfig {
    id: string;           // e.g. 'rank-1', 'rank-2'
    name: string;         // e.g. 'Junior', 'Senior', 'Chuyên gia'
    order: number;        // Thứ tự cấp bậc (1 = thấp nhất)
    color?: string;       // Màu badge hiển thị
}

export interface PhotoSalaryRule {
    type?: 'detail' | 'fixed'; // New: Config mode
    value?: number;            // New: Fixed amount
    percentRules?: PercentRule[]; // New: Upsell rules
    perConcept: number;
    perPhoto: number | { baseRate: number; tierThreshold: number; tierRate: number };
    editorPaymentType?: 'per_photo' | 'fixed'; // Hậu kỳ: theo ảnh sửa hoặc cố định
    editorFixedAmount?: number; // Lương cố định cho hậu kỳ (VNĐ/gói)
    eventDay?: {
        engagement: number;
        wedding: number;
        combo: number;
        travelSurcharge?: number;
    };
    travelSurcharge?: number;
}

export interface MakeupSalaryRule {
    type?: 'detail' | 'fixed'; // New: Config mode
    value?: number;            // New: Fixed amount
    percentRules?: PercentRule[]; // New: Upsell rules
    studio: {
        firstConcept: number;
        nextConcept: number;
    };
    eventDay: {
        base: number;
        travelFeePerKm: number;
    };
}


export type PaymentStepType = 'percent' | 'amount' | 'remaining';
export type PaymentRelatedDate = 'creationDate' | 'shootDate' | 'engagementDate' | 'weddingDate' | 'handoverDate' | 'custom';

export interface PaymentScheduleStep {
    step: number;
    label: string; // e.g. "Đặt cọc", "Ngày chụp"
    content: string; // e.g. "Thanh toán 50%..."
    paymentType?: PaymentStepType;
    paymentValue?: number; // 50 for 50% or 5000000
    relatedDateKey?: PaymentRelatedDate;
    highlight?: boolean;
}



export type SalaryCalculationBase = 'package_price' | 'total_contract' | 'net_revenue' | 'incurred_costume' | 'incurred_print';

export interface PercentRule {
    percent: number;
    base: SalaryCalculationBase;
}

export interface SalaryRules {
    otRate: number;
    standardWorkingDays: number; // New configurable field
    bonuses: {
        attendance: { amount: number; maxLeaveDays: number };
        fiveStarRating: { amount: number; condition: string };
        excellentStaff: number;
        kpi: {
            sale: KPITier[];
        };
    };
    penalties: Record<string, PenaltyRule[]>;

    freelancer?: {
        dailyWage: number;
        mealAllowance: number;
        kpi: KPITier[];
        photo?: Partial<Record<ComboCategory, PhotoSalaryRule>>;
        makeup?: Partial<Record<ComboCategory, MakeupSalaryRule>>;
        reception?: { category: ComboCategory, type?: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        sale?: { category: ComboCategory, type?: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        upsell?: {
            printProduct?: { photo: number; reception: number };
            extraRental?: { reception: number };
        };
        customTeams?: Record<string, any>;
    };
    apprentice?: {
        productSalaryRate: number;
        bonusRate: number;
        photo?: Partial<Record<ComboCategory, PhotoSalaryRule>>;
        makeup?: Partial<Record<ComboCategory, MakeupSalaryRule>>;
        reception?: { category: ComboCategory, type?: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        sale?: { category: ComboCategory, type?: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        upsell?: {
            printProduct?: { photo: number; reception: number };
            extraRental?: { reception: number };
        };
        customTeams?: Record<string, any>;
    };
    director?: {
        photo?: Partial<Record<ComboCategory, PhotoSalaryRule>>;
        makeup?: Partial<Record<ComboCategory, MakeupSalaryRule>>;
        reception?: { category: ComboCategory, type?: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        sale?: { category: ComboCategory, type?: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        upsell?: {
            printProduct?: { photo: number; reception: number };
            extraRental?: { reception: number };
        };
        customTeams?: Record<string, any>;
    };
    sale: { category: ComboCategory, type: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: 'after_deposit' | 'after_shoot' | 'after_delivery' | 'contract_signing' | 'after_concept' | 'engagement_return' | 'wedding_return' | 'custom'; phases?: { phase: string; value: number }[] }[];
    reception: { category: ComboCategory, type: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: 'after_deposit' | 'after_shoot' | 'after_delivery' | 'contract_signing' | 'after_concept' | 'engagement_return' | 'wedding_return' | 'custom'; phases?: { phase: string; value: number }[] }[];
    photo: Partial<Record<ComboCategory, PhotoSalaryRule>>;
    makeup: Partial<Record<ComboCategory, MakeupSalaryRule>>;
    upsell?: {
        printProduct?: { photo: number, reception: number };
        extraRental?: { reception: number };
    };
    customerPaymentSchedules?: Record<string, PaymentScheduleStep[]>;
    paymentNotes?: Record<string, string>;
    customTeams?: Record<string, { category: ComboCategory, type: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[]>;

    // Dynamic configuration
    disabledCategories?: ComboCategory[];  // Categories to hide from UI
    enabledSalaryTeams?: Team[];           // Teams from personnel list to show in salary config

    // Rank-based salary system
    staffRanks?: StaffRankConfig[];
    // Per-rank salary overrides: rankId → { team → category → salary config }
    rankSalaryOverrides?: Record<string, {
        photo?: Partial<Record<ComboCategory, PhotoSalaryRule>>;
        makeup?: Partial<Record<ComboCategory, MakeupSalaryRule>>;
        sale?: { category: ComboCategory; type: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        reception?: { category: ComboCategory; type: 'percent' | 'amount'; value: number; percentRules?: PercentRule[]; paymentPhase?: string; phases?: { phase: string; value: number }[] }[];
        customTeams?: Record<string, any>;
    }>;

    // Secondary team salary config
    secondaryTeamSalaryMode?: 'default_rank' | 'main_rank';
}

export interface PromotionStep {
    level: number;
    title: string;
    description: string;
    color: string;
}

export interface CommissionStep {
    step: number;
    title: string;
    rewardLabel: string;
    description: string;
}

export interface KpiTable {
    columns: string[]; // e.g. ["Mốc HĐ (>=)", "Mức thưởng"]
    rows: { label: string; value: string }[];
}

export interface TeamPolicy {
    mission: string[];
    responsibilities: {
        customer?: string[];
        studio?: string[];
    };
    salaryMode: string;
    kpiBonus: string[];
    specificRules: string[];
    commissionSteps?: CommissionStep[];
    kpiTable?: KpiTable;
}

export interface PersonnelPolicyConfig {
    generalRules: string[];
    cultureRules?: string[];
    leavePolicy?: string;
    imageUsageRules: string[];
    promotionPath: PromotionStep[];
    teams: Partial<Record<Team, TeamPolicy>>;
}

export interface SurchargeRates {
    // Existing fields... (I need to find the definition to append properly, but since I can't see it, I will just add the interfaces here and assuming I can modify SurchargeRates later or it's in another file)
    // Actually, I should find SurchargeRates definition first.
    // Use grep_search to find it.
}

export interface SalaryRuleVersion {
    effectiveDate: string;
    rules: SalaryRules;
}

export interface AutomationRule {
    id: string;
    name: string;
    description: string;
    enabled: boolean;
    channel: 'manual' | 'zalo_oa';
    timing: {
        value: number;
        unit: 'days' | 'hours' | 'minutes';
        type: 'before' | 'after';
        timeOfDay?: string;
    };
    templates: Record<string, string>;
    applyToCategories?: string[];
}

export interface BankAccountInfo {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
}

export interface AccountInfo {
    username: string;
    password?: string;
    isActive?: boolean;
}

export interface Staff {
    id: number;
    name: string;
    title: Title;
    team: Team;              // Team chính (lương cơ bản)
    secondaryTeams?: Team[]; // Team phụ (lương sản phẩm cross-team)
    avatarUrl: string;
    phone: string;
    email: string;
    dob?: string;
    startDate?: string;
    identityCard?: string;
    address?: string;
    relativePhone?: string;
    salary: {
        base: number;
        allowance: number;
    };
    allowanceHistory?: AllowanceRecord[];
    account?: AccountInfo;
    bankAccount?: BankAccountInfo;
    finalStats?: any;
    endDate?: string;
    rankId?: string;  // References StaffRankConfig.id
    rankHistory?: RankHistoryRecord[];
}

export interface AllowanceRecord {
    effectiveDate: string;
    amount: number;
}

export interface RankHistoryRecord {
    fromRankId?: string;
    toRankId?: string;
    changedAt: string;
    changedBy: string;
}

export interface CustomerInfo {
    salutation: Salutation;
    name: string;
    phone: string;
    address: string;
    source: CustomerSource;
    sourceDetail?: string;
    mapLink?: string;
    customerId?: string;
}

export interface CustomerProfile {
    id: string;
    name: string;
    phone: string;
    address?: string;
    source: string;
    totalSpent: number;
    contractCount: number;
    rank: string;
    status: string;
    lastInteractionDate: string;
    receivedDate?: string;
    leadStatus?: LeadProcessStatus;
    notes?: string;
    leadSourceDetail?: string;
    facebookUrl?: string;
    sourceDetail?: string;
    email?: string;
    assignedStaffId?: number;
    studioDate?: string;
    weddingDate?: string;
}

export interface CustomerFeedback {
    rating: number;
    comment: string;
    date: string;
    staffRatings?: Record<number, number>;
    staffComments?: Record<number, string>;
}

export interface PaymentHistoryEntry {
    id: string;
    date: string;
    amount: number;
    method: string;
    recipientId: number;
    notes?: string;
    proofImageUrl?: string;
    createdAt?: string;
    createdBy?: string;
}

export interface PaymentInstallment {
    name: string;
    amount: number;
    date: string | null;
    dateDescription: string;
    description: string;
}

export interface SelectedItemCostume {
    inventoryItemId: string;
    variantId: string;
    name: string;
    size?: string;
    quantity: number;
    status: CostumeGroupStatus;
    rentalPrice: number;
    source: string;
    discountType?: 'amount' | 'percent';
    discountValue?: number;
    groupNote?: string;
    returnLog?: ItemReturnDecision[];
    accessories?: SelectedItemWithDates[];
    selectedBy?: 'customer' | 'staff';
}

export interface SelectedItemWithDates extends SelectedItemCostume {
    rentalDates?: {
        pickupDate: string;
        usageDate: string;
        returnDate: string;
    };
}

export interface CostumeServiceSelection {
    useService: boolean;
    items: SelectedItemCostume[];
    notes: string;
    status: CostumeGroupStatus;
    extraRentals?: SelectedItemCostume[];
    extraRentalsNotes?: string;
}

export interface ExtraMakeupServiceAssignment {
    id: string;
    staffId?: number;
    startTime?: string;
    endTime?: string;
}

export interface ExtraMakeupService {
    id: string;
    serviceId: string;
    locationType?: 'sync' | 'studio' | 'home_bride' | 'home_groom' | 'other';
    otherLocationAddress?: string;
    travelDistanceKm?: number;
    target?: 'bride_mother' | 'groom_mother';
    quantity?: number;
    staffId?: number;
    startTime?: string;
    endTime?: string;
    assignments?: ExtraMakeupServiceAssignment[];
}

export interface MakeupServiceSelection {
    useService: boolean;
    staffId?: number;
    extraServices: ExtraMakeupService[];
    locationType?: 'studio' | 'home_bride' | 'home_groom' | 'other';
    otherLocationAddress?: string;
    travelDistanceKm?: number;
    manualTravelFee?: number;
    feeMode?: 'km' | 'manual';
    startTime?: string;
    endTime?: string;
}

export interface PhotographyServiceSelection {
    useService: boolean;
    staffId?: number;
    locationType?: 'groom_home' | 'bride_home' | 'groom_to_bride' | 'bride_to_groom' | 'other';
    otherLocationAddress?: string;
    travelDistanceKm?: number;
    startTime?: string;
    endTime?: string;
    driveLinks?: {
        original?: string;
        edited?: string;
    };
}

export interface DayCompletionStatus {
    Photo?: boolean;
    Makeup?: boolean;
    Reception?: boolean;
    completedAt?: Record<string, string>;
    completedBy?: Record<string, string>;
    detailStatus?: Record<string, boolean>;
}

export interface StudioEventDayDetails {
    date?: string;
    pickupDate?: string;
    returnDate?: string;
    receptionStaffId?: number;
    makeup: MakeupServiceSelection;
    photography: PhotographyServiceSelection;
    costumes: Record<CostumeRoleKey, CostumeServiceSelection> & { extraRentals?: SelectedItemCostume[], extraRentalsNotes?: string };
    completionStatus?: DayCompletionStatus;
    costumeWishlist?: string[]; // inventoryItemIds
}

export interface StudioWeddingDetails {
    engagementDay: StudioEventDayDetails;
    weddingDay: StudioEventDayDetails;
}

export interface CostumeSelection {
    type: 'self' | 'studio';
    items: SelectedItemCostume[];
}

export interface ConceptSelection {
    conceptId: string;
    customConceptDescription?: string;
    costumes: Record<string, CostumeSelection>;
    makeupAssignments: Record<string, { enabled: boolean; staffId?: number; layoutId?: string }>;
    notes?: string;
    isFree?: boolean;
}

export interface ShootDayInfo {
    date?: string;
    startTime?: string;
    endTime?: string;
    personnel: {
        Photo?: number;
        Makeup?: number;
        Sale?: number;
        'Lễ Tân'?: number;
    };
    concepts: ConceptSelection[];
    completionStatus?: DayCompletionStatus;
    locationType?: 'studio' | 'other';
    otherLocationAddress?: string;
}

export interface IncludedPrintProduct {
    id: string;
    productId: string;
    name: string;
    quantity: number;
    originalName?: string;
    selectedFrameCode?: string;
}

export interface AddedPrintProduct extends IncludedPrintProduct {
    price: number;
    upgradeFromId?: string;
}

export interface ProductHandoverInfo {
    assignedStaffId?: number;
    productHandoverStatus?: ProductProgressStatus;
    progressHistory?: { status: ProductProgressStatus; date: string; user: string }[];
    editedPhotoInfo: {
        returnDate?: string;
        extraEditedCount?: number;
        originalPhotoLink?: string;
        editedPhotoLink?: string;
        printPhotoLink?: string;
        // New fields
        selectedPhotos?: PhotoSelection[];
        extraFee?: number;
        selectionHistory?: PhotoSelectionHistory[];
        likedPhotoIds?: string[]; // List of photo IDs/names that are 'hearted'
        downloadedPhotoIds?: string[]; // List of photo IDs/names that were downloaded
    };
    printedProductInfo: {
        returnDate?: string;
        includedProducts: IncludedPrintProduct[];
        addedProducts: AddedPrintProduct[];
        // New fields
        printSelections?: Record<string, string[]>; // Map productId -> photoIds
    };
}

export interface SelectedContractItem {
    id: string;
    type: ContractServiceItemType;
    item: ComboPackage | SingleService | PrintProduct;
    quantity: number;
    discountType: 'amount' | 'percent';
    discountValue: number;
    priceAdjustments?: { amount: number; reason: string }[];
    rentalDates?: {
        pickupDate: string;
        usageDate: string;
        returnDate: string;
    };
    memberInfo?: Record<string, any>;
    shootDayInfo?: ShootDayInfo;
    studioWeddingDetails?: StudioWeddingDetails;
    productHandoverInfo?: ProductHandoverInfo;
    rentalStatus?: CostumeGroupStatus;
    returnStatus?: ReturnStatus;
    makeupDetail?: MakeupServiceSelection;
    completionStatus?: DayCompletionStatus;
    executionDate?: string; // For Single Service execution date
    // PSC-specific details
    pscDetails?: {
        eventDate?: string;
        photographers: PSCPhotographerAssignment[];
        locationType?: 'groom_home' | 'bride_home' | 'venue' | 'other';
        locationAddress?: string;
    };
}

export interface Contract {
    id: string;
    creationDate: string;
    customerInfo: CustomerInfo;
    items: SelectedContractItem[];
    totalAmount: number;
    totalDiscount: number;
    finalAmount: number;
    deposit: number;
    paymentSchedule: PaymentInstallment[];
    paymentHistory: PaymentHistoryEntry[];
    zaloGroup?: { name: string; link: string };
    status: 'Đang thực hiện' | 'Hoàn thành' | 'Đã hủy';
    editHistory: EditHistoryRecord[];
    cachedConfig?: SurchargeRates;
    feedback?: CustomerFeedback;
    cancellationInfo?: {
        reason: string;
        refundAmount: number;
        compensationAmount: number;
        isFullRefund: boolean;
        cancelledDate: string;
    };
    staffWorkStatus?: any;
    salarySnapshot?: {
        capturedAt: string; // ISO timestamp when snapshot was taken
        rules: SalaryRules; // Complete salary configuration at creation time
        version?: string; // Optional version identifier
        teamModes?: Record<string, Record<string, TeamSalaryMode[]>>; // {teamId: {titleKey: salaryModes[]}}
    };
    driveFolderId?: string; // Google Drive contract folder ID for Raw cleanup
    completedAt?: string; // ISO timestamp when contract was marked as completed
    rawCleaned?: boolean; // Whether Raw folder has been auto-deleted
}

export interface EditHistoryRecord {
    date: string;
    user: string;
    team: string;
    field: string;
    oldValue: string;
    newValue: string;
}

export interface SalaryComponentConfig {
    type: 'percent' | 'amount';
    value: number;
    percentRules?: PercentRule[];
    paymentPhase?: 'after_deposit' | 'after_shoot' | 'after_delivery' | 'contract_signing' | 'after_concept' | 'engagement_return' | 'wedding_return' | 'custom' | string;
    phases?: { phase: string; value: number }[];
}

export interface ComboPackageSalaryConfig {
    sale: SalaryComponentConfig;
    reception: SalaryComponentConfig;
    photo: {
        perConcept: number;
        perPhoto: number;
    };
    makeup: {
        studio: {
            firstConcept: number;
            nextConcept: number;
        };
        eventDay: {
            base: number;
            travelFeePerKm: number;
        };
        family?: {
            bigGirl: number;
            littleGirl: number;
        };
    };
}

export interface EventDayConfig {
    photography?: boolean;
    makeupSessions?: number;
    makeupLocation?: string;
    maxTravelDistance?: number;

    // Limits
    brideAoDai?: number;
    groomAoDai?: number;
    groomsmenAoDai?: number;
    bridesmaidsAoDai?: number;

    brideDress?: number;
    groomSuit?: number;

    maxBrideDressValue?: number; // VND
}

// PSC (Phóng Sự Cưới) - Photography-only event day service
export interface PSCPhotographerAssignment {
    staffId?: number;
    startTime?: string;
    endTime?: string;
    location?: string;
    locationAddress?: string;
}

export interface PSCConfig {
    photoCount: number; // Number of photographers required (1-5)
    structure: 'engagement' | 'wedding' | 'combined'; // Event structure
    quotationNote?: string; // Note displayed on quotation
}

export interface ComboPackage {
    id: string;
    category: ComboCategory;
    packageCode?: string; // Max 2 chars
    name: string;
    description: string;
    locationType?: 'studio' | 'other';
    defaultLocation?: string;
    originalPrice?: number;
    salePrice: number;
    involvedTeams: Team[];
    shootInfo: {
        duration: number;
        concepts?: number;
        costumes?: number;
        maxMembers?: number;
    };
    productInfo: {
        editedPhotos: number;
        includedPrints: IncludedPrintProduct[];
    };
    eventDays?: {
        engagement?: EventDayConfig;
        wedding?: EventDayConfig;
    };
    salaryConfig?: ComboPackageSalaryConfig; // Official Staff
    freelancerSalaryConfig?: ComboPackageSalaryConfig;
    apprenticeSalaryConfig?: ComboPackageSalaryConfig;
    // PSC-specific configuration
    pscConfig?: PSCConfig;
    // Fixed salary amounts per team (when type='amount' is chosen in salary rules)
    fixedTeamSalaries?: Record<Team, number | { total: number; phases?: Record<string, number> }>; // Supports flat amount or phased amount
    // Per-rank fixed salaries: rankId → { team → amount }
    rankFixedTeamSalaries?: Record<string, Record<string, number>>;

    // Display Configuration (Overrides auto-generated text on Price List)
    displayConfig?: {
        shootDetails?: string[];   // Lines for "Buổi chụp Studio" or equivalent
        productDetails?: string[]; // Lines for "Sản phẩm nhận được"
        eventDetails?: string[];   // Lines for "Quà tặng ngày tổ chức" or events
    };
}

export interface SingleService {
    id: string;
    category: ServiceCategory;
    name: string;
    price: number;
    employeeSalary?: number;
    freelancerSalary?: number;
    location?: string;
    duration?: number;
    travelSurcharge?: boolean;
    costumeId?: string;
}

export interface PrintProduct {
    id: string;
    group: PrintProductGroup;
    name: string;
    size: string;
    material: string;
    frame: string;
    costPrice: number;
    salePrice: number;
    imageUrl?: string;
}

export interface DigitalProduct {
    id: string;
    name: string;
    price: number;
    description: string;
}

export interface InventoryPiece {
    id: string; // Unique QR code: e.g., SS-BLT-01-M-01
    status: InventoryItemStatus;
    location: string;
    notes?: string;
}

export interface InventoryItemVariant {
    id: string;
    size: string;
    quantity: number;
    location: string;
    status: InventoryItemStatus;
    originalLocation?: string;
    suggestedHeight?: string;
    suggestedWeight?: string;
    imageUrl?: string;
    pieces: InventoryPiece[]; // Individual tracked pieces
}

export interface UsageRecord {
    contractId: string;
    variantId: string;
    startDate: string;
    endDate: string;
    customerName: string;
    purpose: string;
    focusContext?: any;
}

export interface EnrichedUsageRecord extends UsageRecord {
    itemId: string;
    itemName: string;
    itemImageUrl: string;
    type: 'past' | 'future';
    subCategory?: string;
    size?: string;
}

export interface InventoryItem {
    id: string;
    name: string;
    category: ItemCategory | 'Khác';
    subCategory?: string;
    itemType?: string;
    groupSku?: string; // Group ID for paired items
    imageUrl: string;
    rentalPrice: number;
    variants: InventoryItemVariant[];
    usageHistory: {
        past: UsageRecord[];
        future: UsageRecord[];
    };
    likes?: {
        contractId: string;
        zaloGroup: string;
        timestamp: string;
    }[];
    details: {
        costPrice: number;
        supplierId: string;
        color?: string;
        material?: string;
        design?: string;
        origin?: 'domestic' | 'foreign';
        style?: string;
        mediaUrl?: string;
        manufacturer?: string;
    };
    editHistory: EditHistoryRecord[];
    suggestedHeight?: string;
    suggestedWeight?: string;
}

export interface Supplier {
    id: string;
    name: string;
    phone: string;
    suppliedItems: SuppliedItem[];
    purchaseChannels: PurchaseChannel[];
    stats: {
        pendingCount: number;
        purchasedCount: number;
        canceledCount: number;
        totalSpent: number;
    };
    type?: 'standard' | 'ecommerce';
    origin?: 'domestic' | 'foreign';
    country?: string;
    sizeCharts?: Record<string, SizeChartConfig>; // Key is Group Name (e.g. "Áo dài")
}

export interface SizeChartConfig {
    male: Record<string, { height: string, weight: string }>;
    female: Record<string, { height: string, weight: string }>;
}

export interface SuppliedItem {
    category: ItemCategory | 'Khác';
    subCategories: string[];
    customCategoryName?: string;
}

export interface PurchaseChannel {
    type: 'Trực tiếp' | 'Online';
    channel?: OnlineChannel;
    link: string;
}

export interface PurchaseOrder {
    id: string;
    supplierId: string;
    orderDate: string;
    buyerId: number;
    status: 'Chờ phê duyệt' | 'Chờ giao' | 'Đã nhận' | 'Đã hủy';
    orderType: 'asset' | 'consumable';
    origin: 'domestic' | 'foreign';
    deposit: number;
    shippingCost: number;
    finalPayment?: number;
    isInventoryImported: boolean;
    depositProofUrl?: string;
    items: PurchaseOrderItem[];
    receiptDate?: string;
    receiverId?: number;
    packageImageUrl?: string;
    paymentProofUrl?: string;
    platformOrderCode?: string;
    productLink?: string;
    cancellationReason?: string;
}

export interface PurchaseOrderItem {
    id: string;
    name: string;
    category?: ItemCategory | 'Khác';
    subCategory?: string;
    itemType?: string;
    price: number;
    color?: string;
    design?: string;
    style?: string;
    material?: string;
    manufacturer?: string;
    sku?: string;
    variants: PurchaseOrderItemVariant[];
    quantity?: number;
}

export interface PurchaseOrderItemVariant {
    size: string;
    quantity: number;
    suggestedHeight?: string;
    suggestedWeight?: string;
    // For Pair items
    sizeMale?: string;
    sizeFemale?: string;
    qtyMale?: number; // Should match quantity but kept for structure
    qtyFemale?: number;
    suggestedHeightMale?: string;
    suggestedWeightMale?: string;
    suggestedHeightFemale?: string;
    suggestedWeightFemale?: string;
    gender?: 'male' | 'female'; // For separate Male/Female variant lines
}

export interface ProcessingItem {
    id: string;
    inventoryItemId: string;
    variantId: string;
    reason: ProcessingReason;
    startDate: string;
    expectedReturnDate?: string;
    cost?: number;
    notes?: string;
}

export interface GalleryAlbum {
    id: string;
    name: string;
    category: string;
    description: string;
    images: string[];
    coverImage?: string;
    status: 'published' | 'draft';
    style?: ConceptStyle;
    customStyle?: string;
    conceptCode?: string;
    linkedInventoryIds?: string[];
    source?: 'upload' | 'shoot'; // 'upload': Created in Gallery, 'shoot': Created from Concept Shoot
    hidden?: boolean; // If true, album is hidden from customer-facing pages but still visible in Gallery
}

export interface CatalogItem {
    id: string;
    name: string;
    description: string;
    pdfUrl: string;
    uploadDate: string;
}

export interface ConceptShootModel {
    id: string;
    name: string;
    role: 'female_model' | 'male_model' | 'bride' | 'groom';
    hiringCost: number;
    paidAmount?: number;
    payerId?: number;
    paymentMethod?: string;
    paymentProofUrl?: string;
    facebookUrl?: string;
    expenseId?: string;
}

export interface ConceptShootExpense {
    id?: string;
    description: string;
    amount: number;
    paidAmount?: number;
    payerId?: number;
    paymentMethod?: string;
    paymentProofUrl?: string;
    expenseId?: string;
}

export interface ConceptShootConcept {
    id: string;
    conceptName: string;
    conceptCode?: string; // New field for Concept Code
    startTime: string;
    endTime: string;
    costumesByModel: Record<string, SelectedItemWithDates[]>;
    costumes: any[];
    makeupAssignments?: Record<string, { enabled: boolean; staffId?: number; layoutId?: string }>;
    notes?: string;
}

export interface ConceptShoot {
    id: string;
    type: 'concept' | 'makeup';
    conceptGroup: ComboCategory;
    shootDate: string;
    personnel: {
        Photo?: number;
        Makeup?: number;
    };
    models: ConceptShootModel[];
    extraExpenses: ConceptShootExpense[];
    concepts: ConceptShootConcept[];
    memberInfo?: any;
    editHistory: EditHistoryRecord[];
}

export interface AdHocEvent {
    id: string;
    type: AdHocEventType;
    date: string;
    startTime: string;
    endTime: string;
    title: string;
    notes: string;
    assignedStaffIds: number[];
    contractId?: string;
    sourceType?: 'Giới thiệu' | 'Online';
    sourceDetail?: string;
}

export interface LeaveRequest {
    id: string;
    staffId: number;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    status: 'Chờ duyệt' | 'Đã duyệt' | 'Từ chối';
    requestDate: string;
    approvedBy?: number;
    rejectionReason?: string;
}

export interface LateEarlyRequest {
    id: string;
    staffId: number;
    type: 'Đi muộn' | 'Về sớm';
    date: string;
    time: string;
    minutes: number;
    reason: string;
    status: 'Chờ duyệt' | 'Đã duyệt' | 'Từ chối';
    requestDate: string;
    approvedBy?: number;
    rejectionReason?: string;
}

export interface OTRequest {
    id: string;
    staffId: number;
    date: string;
    startTime: string;
    endTime: string;
    minutes: number;
    contractId?: string;
    reason: string;
    status: 'Chờ duyệt' | 'Đã duyệt' | 'Từ chối';
    requestDate: string;
    approvedBy?: number;
    finalMinutes?: number;
    rejectionReason?: string;
}

export interface PasswordResetRequest {
    id: string;
    username: string;
    staffName: string;
    status: 'Chờ duyệt' | 'Đã cấp lại' | 'Từ chối';
    requestDate: string;
    newPassword?: string;
    approvedBy?: number;
}

export interface Expense {
    id: string;
    date: string;
    amount: number;
    category: ExpenseCategory;
    description: string;
    payerId: number;
    sourceId?: string;
    sourceType?: 'PurchaseOrder' | 'ConceptShoot' | 'Salary' | 'FixedCost' | 'Manual' | 'Print';
    status?: 'Đã thanh toán' | 'Thanh toán 1 phần';
    totalAmount: number;
    paidAmount: number;
    remainingAmount: number;
    payments?: ExpensePayment[];
    contractId?: string;
}

export interface ExpensePayment {
    id: string;
    date: string;
    amount: number;
    method: string;
    payerId?: number;
    notes?: string;
    proofImageUrl?: string;
}

export interface FixedPayment {
    id: string;
    description: string;
    amount: number;
    dueDate: number;
    autoDeduct: boolean;
    bankAccount?: BankAccountInfo;
}

export interface PrintPayment {
    id: string;
    date: string;
    amount: number;
    paidForContractIds: string[];
    notes?: string;
    payerId: number;
    method?: string;
    proofImageUrl?: string;
}

export interface MonthlySalaryAdjustment {
    staffId: number;
    month: string;
    lamThem: number;
    support: number;
    thueDo: number;
    sale: number;
    luongTrachNhiem: number;
    thuongNhanVienXuatSac: number;
    thuongDoanhSo: number;
    thuongKPI: number;
    thuongThamNien: number;
    troCapKhac: number;
    giamTru: number;
    giamTruReason: string;
}

export interface BalanceAdjustment {
    id: string;
    month: string;
    amount: number;
    cashAmount?: number;
    transferAmount?: number;
    reason: string;
    updatedBy: string;
    updatedAt: string;
}

export interface SalaryRecord {
    id: string;
    staffId: number;
    contractId: string;
    date: string;
    role: Team;
    description: string;
    amount: number;
}

export interface StudioInfo {
    name: string;
    address: string;
    phone: string;
    email: string;
    taxCode?: string;
    googleMapLink?: string;
    facebookLink?: string;
    tiktokLink?: string;
    zaloLink?: string;
    instagramLink?: string;
    bankAccount?: BankAccountInfo;
    contractConfig?: ContractConfig; // New optional field
}

export interface GoogleDriveBackupConfig {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    destinationFolderId: string;
    lastBackup: string | null;
}

export interface GoogleDriveInfo {
    accountEmail: string;
    rootFolderId: string;
    enabled?: boolean; // NEW: Toggle to enable/disable Google Drive integration
    serviceAccountKey?: string; // JSON key content for Service Account (zero-popup auth)
    backupConfig?: GoogleDriveBackupConfig;
    integration?: { // Unified Drive Integration (Auto-link & View)
        enabled: boolean;
        apiKey: string;
        clientId: string;
        autoCreateFolders?: boolean; // Auto create folder structure logic
        rawCleanupDays?: number; // Auto-delete Raw folder after N days of contract completion (0 = disabled)
    };
}

export interface ZaloApiInfo {
    appId: string;
    secretKey: string;
    oaId: string;
    groupTemplates: {
        wedding: string;
        general: string; // {{id}} chụp {{category}} {{salutation}} {{name}}
    };
    autoAddMembers: boolean;
}

export interface GeminiApiInfo {
    apiKey: string;
}

export interface GoogleMapsApiInfo {
    apiKey: string;
}

export interface NASStorageInfo {
    enabled: boolean;
    serverAddress: string;    // IP/hostname NAS (vd: 192.168.1.100)
    sharedFolder: string;     // Tên shared folder (vd: /Studio/Photos)
    port?: number;            // Port (default 445 SMB)
    protocol: 'SMB' | 'NFS' | 'WebDAV';
    username: string;
    password: string;
    autoSync?: boolean;       // Tự động đồng bộ ảnh
    syncFolder?: string;      // Thư mục đồng bộ mặc định
}

export interface SurchargeRates {
    makeup: {
        travelFeePerKm: number;
        travelFeeSalaryPerKm: number;
        calculationMode?: 'km' | 'manual';
    };
    photo: {
        engagementExtra: number;
        engagementExtraSalary: number;
        weddingExtra: number;
        weddingExtraSalary: number;
        combinedExtra: number;
        combinedExtraSalary: number;
        travelSurcharge: number;
        travelSurchargeSalary: number;
    };
    edit: {
        extraPerPhoto: number;
        extraPerPhotoSalary: number;
        byCategory?: Partial<Record<ComboCategory, { price: number; salary: number }>>;
    };
    personnelPolicy?: PersonnelPolicyConfig;
    // Cấu hình ngày lấy đồ/trả đồ và trả sản phẩm
    scheduleDefaults?: {
        // Ngày lấy đồ: X ngày trước ngày sự kiện
        costumePickupDaysBefore: number; // Default: 2
        // Ngày trả đồ: X ngày sau ngày sự kiện
        costumeReturnDaysAfter: number; // Default: 2
        // Ngày trả ảnh sửa: X ngày sau ngày chụp
        editedPhotoReturnDaysAfter: number; // Default: 7
        // Ngày trả ảnh in: X ngày sau ngày chụp (hoặc cùng ngày lấy đồ cưới)
        printedPhotoReturnDaysAfter: number; // Default: 7
        // Khoảng cách tối thiểu giữa trả ảnh sửa và trả ảnh in (ngày)
        minDaysBetweenEditedAndPrinted: number; // Default: 4
        // Khoảng cách tối thiểu giữa trả ảnh in và ngày cưới (ngày)
        minDaysBeforeWeddingForPrinted: number; // Default: 2
        // Ngưỡng ngày giữa chụp và cưới để áp dụng logic khác (ngày)
        shootToWeddingThreshold: number; // Default: 15
        // Ngày trả ảnh sửa khi chụp-cưới gần: X ngày trước ngày cưới
        editedReturnDaysBeforeWedding: number; // Default: 5
    };
}

export interface SloganStyle {
    color: string;
    fontSize: string;
    fontFamily: string;
    top: number; // percentage 0-100
    left: number; // percentage 0-100
    textAlign: 'left' | 'center' | 'right';
    textShadow: string;
}

export interface ServicePageConfig {
    category: ComboCategory;
    heroImage: string;
    heroVideoUrl?: string;
    slogan: string;
    description: string;
    eduContent: string;
    heroImagePosition?: { x: number; y: number };
    heroImageZoom?: number;
    sloganStyle?: SloganStyle;

    // Concept Section Customization
    conceptSectionLabel?: string;      // Default: "Phong cách & Xu hướng"
    conceptSectionTitle?: string;      // Default: "Đa dạng Concept - Đậm chất Nghệ thuật"
    conceptSectionDescription?: string; // Custom description text

    // Section Visibility
    showPricingSection?: boolean;      // Default: true - Hide/show combo packages
}

export interface CustomerViewConfig {
    imageUrl: string;
    position: { x: number; y: number };
    zoom: number;
    aboutImageUrl?: string;
    serviceCardConfig?: ImageConfig;
    enableSnowEffect?: boolean;
    servicePages?: ServicePageConfig[];

    // Home Page Extended Config
    homeSlogan?: string;
    homeDescription?: string;
    homeVideoUrl?: string;
    homeEduContent?: string;
    homeSloganStyle?: SloganStyle;

    // Content Configuration
    aboutTitle?: string;
    aboutContent?: string;
    teamTitle?: string;
    pricingTitle?: string;
    pricingSubtitle?: string;
    productsTitle?: string;
    productsSubtitle?: string;
}

export interface ImageConfig {
    imageUrl: string;
    position: { x: number; y: number };
    zoom: number;
}

export interface ThemeColors {
    light: { bg: string; card: string; };
    dark: { bg: string; card: string; };
}

export interface CostumeReturnPayload {
    isLate: boolean;
    returnMode: 'primary' | 'deferred';
    decisions: {
        groupKey: CostumeRoleKey | 'extraRentals';
        inventoryItemId: string;
        variantId: string;
        itemInstanceIndex: number;
        resolvingLogIndex?: number;
        decisionData: Omit<ItemReturnDecision, 'decisionId' | 'resolved' | 'resolvedDate'>;
    }[];
}

export interface ItemReturnDecision {
    decisionId: string;
    condition: CostumeReturnCondition;
    action?: 'compensate' | 'return-later';
    notes?: string;
    compensationAmount?: number;
    depositAmount?: number;
    decisionDate: string;
    resolved?: boolean;
    resolvedDate?: string;
    newReturnDate?: string;
    newLocation?: string;
}

export interface BlockedItemDetail {
    variantId: string;
    startDate: string;
    endDate: string;
    contextLabel: string;
}

export interface RevenueLineItem {
    description: string;
    amount: number;
    group: string;
    type: 'combo' | 'extra' | 'discount' | 'compensation_in';
}

export interface AttendanceDay {
    date: string;
    checkIn: string;
    checkOut: string;
    status: 'Đi làm' | 'Nghỉ phép' | 'Đi muộn' | 'Về sớm' | 'Làm thêm (OT)' | 'Nghỉ có lương' | 'Nghỉ không lương';
    note: string;
    colorClass: string;
    otMinutes: number;
    isLeave: boolean;
}

export interface FinancialDetailItem {
    name: string;
    amount: number;
    type: 'base' | 'product' | 'bonus' | 'deduction';
}

export interface Withdrawal {
    id: string;
    date: string;
    amount: number;
    notes: string;
    method?: 'Tiền mặt' | 'Chuyển khoản';
    proofImageUrl?: string;
}

export interface MakeupLayout {
    id: string;
    name: string;
    category: ComboCategory;
    imageUrl: string;
    conceptCode?: string;
}

export interface MusicTrack {
    id: string;
    name: string;
    url: string;
}

export type MusicLibrary = Record<ComboCategory, MusicTrack[]>;
