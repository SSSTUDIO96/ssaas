
import { Contract, SelectedContractItem, ComboPackage, ContractServiceItemType, CostumeServiceSelection } from '../types';
import { initialComboPackages } from './pricing/comboPackages';
import { initialSurchargeRates } from './settingsData';
import { calculateContractTotals, generatePaymentSchedule } from '../utils/financialUtils';

// --- HELPERS ---
const today = new Date();

// Hàm lấy ngày lệch so với hôm nay
const getRelativeDateObj = (days: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() + days);
    return d;
};

// Hàm format ngày cho ID: ddmmyy (Ví dụ: 250524)
const formatDateForId = (date: Date) => {
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = String(date.getFullYear()).slice(-2);
    return `${d}${m}${y}`;
};

// Hàm format ngày cho dữ liệu: YYYY-MM-DD
const formatDateIso = (date: Date) => {
    return date.toISOString().split('T')[0];
};

// --- DATA GENERATOR ---
const generateDemoContract = (
    index: number,
    category: string,
    customerName: string,
    status: 'Đang thực hiện' | 'Hoàn thành' | 'Đã hủy',
    daysOffset: number, // Negative for past, Positive for future
    hasDebt: boolean = false
): Contract => {
    // 1. Find Package
    const pkg = initialComboPackages.find(p => p.category === category) || initialComboPackages[0];

    // 2. Dates
    const creationDate = getRelativeDateObj(daysOffset);
    const creationDateStr = formatDateIso(creationDate);
    const shootDateStr = formatDateIso(getRelativeDateObj(daysOffset + 5));
    const returnDateStr = formatDateIso(getRelativeDateObj(daysOffset + 15));

    // 3. Member Info Logic
    let memberInfo: any = {};
    let zaloNameSuffix = "";

    if (category === 'Cưới Studio' || category === 'Couple') {
        const bride = customerName.split(' ')[1] || 'Cô Dâu';
        const groom = 'Chú Rể';
        memberInfo = { brideName: bride, groomName: groom };
        zaloNameSuffix = `CD ${bride} CR ${groom}`;
    } else if (category === 'Gia đình') {
        memberInfo = { numMembers: 4, members: [{ role: 'Bố' }, { role: 'Mẹ' }, { role: 'Con trai' }, { role: 'Con gái' }] };
        zaloNameSuffix = `Gia đình ${customerName}`;
    } else if (category === 'Baby') {
        memberInfo = { babies: [{ gender: 'Bé trai', name: 'Bi' }] };
        zaloNameSuffix = `Bé Bi - ${customerName}`;
    } else {
        memberInfo = { member: { height: '1m60', weight: '50kg' } }; // Single person
        zaloNameSuffix = `${category} ${customerName}`;
    }

    // 4. Contract Item
    const item: SelectedContractItem = {
        id: `item-${index}`,
        type: 'Gói Combo',
        item: pkg,
        quantity: 1,
        discountType: 'amount',
        discountValue: 0,
        priceAdjustments: [],
        memberInfo: memberInfo,
        shootDayInfo: {
            date: shootDateStr,
            startTime: '08:00',
            endTime: '11:00',
            personnel: { Sale: 3, "Lễ Tân": 2, Photo: 1, Makeup: 5 },
            concepts: [{ conceptId: 'custom', customConceptDescription: `${category} Concept Demo`, costumes: {}, makeupAssignments: {} }],
            completionStatus: {
                Photo: status === 'Hoàn thành',
                Makeup: status === 'Hoàn thành',
                Reception: status === 'Hoàn thành'
            }
        },
        productHandoverInfo: {
            assignedStaffId: 4,
            editedPhotoInfo: { returnDate: formatDateIso(getRelativeDateObj(daysOffset + 10)), extraEditedCount: 0 },
            printedProductInfo: {
                returnDate: returnDateStr,
                includedProducts: pkg.productInfo.includedPrints,
                addedProducts: []
            },
            productHandoverStatus: status === 'Hoàn thành' ? 'Bàn giao hoàn tất' : 'Đã chọn ảnh sửa (Chờ sửa)'
        }
    };

    // Specific Wedding Details
    if (category === 'Cưới Studio') {
        item.studioWeddingDetails = {
            engagementDay: {
                date: formatDateIso(getRelativeDateObj(daysOffset + 20)),
                pickupDate: formatDateIso(getRelativeDateObj(daysOffset + 18)),
                returnDate: formatDateIso(getRelativeDateObj(daysOffset + 21)),
                receptionStaffId: 2,
                makeup: { useService: true, staffId: 5, locationType: 'studio', extraServices: [] },
                photography: { useService: true, staffId: 1 },
                costumes: {
                    bride: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    groom: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    bridesmaids: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    groomsmen: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    extraRentals: []
                }
            },
            weddingDay: {
                date: formatDateIso(getRelativeDateObj(daysOffset + 30)),
                pickupDate: formatDateIso(getRelativeDateObj(daysOffset + 28)),
                returnDate: formatDateIso(getRelativeDateObj(daysOffset + 31)),
                receptionStaffId: 2,
                makeup: { useService: true, staffId: 5, locationType: 'home_bride', travelDistanceKm: 15, extraServices: [] },
                photography: { useService: true, staffId: 1 },
                costumes: {
                    bride: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    groom: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    bridesmaids: { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    groomsmen: { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    extraRentals: []
                }
            }
        };
    }

    const { finalAmount } = calculateContractTotals([item], initialSurchargeRates);

    // Payment Logic
    const deposit = 1000000;
    const paymentSchedule = generatePaymentSchedule(finalAmount, deposit, [item], initialSurchargeRates, creationDateStr);

    const paymentHistory = [];
    // Always pay deposit
    paymentHistory.push({
        id: `pay-${index}-1`,
        date: creationDateStr,
        amount: deposit,
        method: 'Chuyển khoản (QR)',
        recipientId: 3,
        notes: 'Đặt cọc giữ lịch'
    });

    if (status === 'Hoàn thành' && !hasDebt) {
        // Fully paid
        paymentHistory.push({
            id: `pay-${index}-2`,
            date: returnDateStr,
            amount: finalAmount - deposit,
            method: 'Tiền mặt',
            recipientId: 2,
            notes: 'Thanh toán hết'
        });
    }

    // GENERATE ID BEFORE CONTRACT OBJECT
    const contractId = `${pkg.id}.${formatDateForId(creationDate)}.${String(index).padStart(2, '0')}`;

    const contract: Contract = {
        id: contractId,
        creationDate: creationDate.toISOString(),
        customerInfo: {
            salutation: index % 2 === 0 ? 'Chị' : 'Anh',
            name: customerName,
            phone: `09${index}888999${index}`,
            address: 'Hà Nội',
            source: 'Facebook'
        },
        items: [item],
        totalAmount: finalAmount,
        totalDiscount: 0,
        finalAmount: finalAmount,
        deposit: deposit,
        paymentSchedule: paymentSchedule,
        paymentHistory: paymentHistory,
        status: status,
        editHistory: [],
        cachedConfig: initialSurchargeRates,
        // *** CRITICAL UPDATE: Enforce ID in Zalo Name ***
        zaloGroup: { name: `${contractId} ${zaloNameSuffix}`, link: '' }
    };

    // Add feedback for completed
    if (status === 'Hoàn thành') {
        contract.feedback = {
            rating: 5,
            comment: "Dịch vụ rất tốt, ekip nhiệt tình!",
            date: returnDateStr,
            staffRatings: { 1: 5, 5: 5 },
            staffComments: {}
        };
    }

    return contract;
};

// ============================================================================
// COMPREHENSIVE DEMO CONTRACT - Full Feature Testing
// ============================================================================

const createComprehensiveDemoContract = (): Contract => {
    // Find Package S4 (Cưới Studio Premium) for full features
    const pkg = initialComboPackages.find(p => p.id === 'S4') || initialComboPackages[0];
    const todayDate = new Date();
    const todayStr = formatDateIso(todayDate);
    const shootDateStr = formatDateIso(getRelativeDateObj(-15)); // Shot 15 days ago
    const editReturnStr = formatDateIso(getRelativeDateObj(-5));  // Edit due 5 days ago
    const printReturnStr = formatDateIso(getRelativeDateObj(5));  // Print due in 5 days

    // --- INCLUDED PRINT PRODUCTS (from printProducts.ts) ---
    const includedPrints: IncludedPrintProduct[] = [
        { id: 'inc-1', productId: 'PP01', name: 'Ảnh phóng 60x90 8K mờ Bọc cạnh bạc', quantity: 2 },
        { id: 'inc-2', productId: 'PP04', name: 'Ảnh để bàn 20x30 8K mờ Bọc cạnh bạc', quantity: 1 },
        { id: 'inc-3', productId: 'PP03', name: 'Ảnh để bàn 15x21 8K siêu trong Bọc cạnh bạc', quantity: 2 },
        { id: 'inc-4', productId: 'PP05', name: 'Ảnh treo tường 15x21 8K siêu trong khung NK3A', quantity: 3 },
    ];

    // --- DEMO IMAGES FOR SELECTION ---
    const demoEditedPhotos = [
        { id: 'photo-1', url: 'https://picsum.photos/seed/wedding1/600/400', name: 'Cô dâu bước vào' },
        { id: 'photo-2', url: 'https://picsum.photos/seed/wedding2/600/400', name: 'Cặp đôi sánh bước' },
        { id: 'photo-3', url: 'https://picsum.photos/seed/wedding3/600/400', name: 'Nụ hôn đầu tiên' },
        { id: 'photo-4', url: 'https://picsum.photos/seed/wedding4/600/400', name: 'Tiệc cưới' },
        { id: 'photo-5', url: 'https://picsum.photos/seed/wedding5/600/400', name: 'Chân dung cô dâu' },
        { id: 'photo-6', url: 'https://picsum.photos/seed/wedding6/600/400', name: 'Chân dung chú rể' },
        { id: 'photo-7', url: 'https://picsum.photos/seed/couple1/600/400', name: 'Couple outdoor' },
        { id: 'photo-8', url: 'https://picsum.photos/seed/couple2/600/400', name: 'Couple studio' },
    ];

    // --- PRINT SELECTIONS (which photos for which products) ---
    const printSelections: Record<string, { photoIds: string[] }> = {
        'inc-1': { photoIds: ['photo-1', 'photo-2'] }, // 2 photos for 2 qty Ảnh phóng 60x90
        'inc-2': { photoIds: ['photo-3'] },            // 1 photo for 1 qty Ảnh để bàn 20x30
        'inc-3': { photoIds: ['photo-5', 'photo-6'] }, // 2 photos for 2 qty Ảnh để bàn 15x21
        'inc-4': { photoIds: ['photo-7', 'photo-8', 'photo-4'] }, // 3 photos for 3 qty Ảnh treo tường
    };

    // --- CONTRACT ITEM ---
    const item: SelectedContractItem = {
        id: 'item-demo-full',
        type: 'Gói Combo',
        item: pkg,
        quantity: 1,
        discountType: 'amount',
        discountValue: 500000, // 500k discount
        priceAdjustments: [],
        memberInfo: {
            brideName: 'Nguyễn Thị Hồng Nhung',
            groomName: 'Trần Văn Đức'
        },
        shootDayInfo: {
            date: shootDateStr,
            startTime: '08:00',
            endTime: '12:00',
            personnel: { Sale: 3, 'Lễ Tân': 2, Photo: 1, Makeup: 5 },
            concepts: [
                {
                    conceptId: 'concept-1',
                    customConceptDescription: 'Cưới truyền thống Áo dài đỏ',
                    costumes: {},
                    makeupAssignments: {
                        bride: { enabled: true, staffId: 5 },
                        groom: { enabled: true, staffId: 5 }
                    }
                },
                {
                    conceptId: 'concept-2',
                    customConceptDescription: 'Váy trắng hiện đại',
                    costumes: {},
                    makeupAssignments: {
                        bride: { enabled: true, staffId: 5 },
                        groom: { enabled: true, staffId: 5 }
                    }
                }
            ],
            completionStatus: { Photo: true, Makeup: true, Reception: true }
        },
        studioWeddingDetails: {
            engagementDay: {
                date: formatDateIso(getRelativeDateObj(10)),
                pickupDate: formatDateIso(getRelativeDateObj(8)),
                returnDate: formatDateIso(getRelativeDateObj(11)),
                receptionStaffId: 2,
                makeup: { useService: true, staffId: 5, locationType: 'home_bride', travelDistanceKm: 20, extraServices: [] },
                photography: { useService: true, staffId: 1 },
                costumes: {
                    bride: { useService: true, items: [], notes: 'Áo dài đỏ đã chọn', status: 'Đã chuẩn bị' },
                    groom: { useService: true, items: [], notes: 'Vest đỏ', status: 'Đã chuẩn bị' },
                    bridesmaids: { useService: true, items: [], notes: '4 phù dâu', status: 'Chưa chuẩn bị' },
                    groomsmen: { useService: true, items: [], notes: '4 phù rể', status: 'Chưa chuẩn bị' },
                    extraRentals: []
                },
                completionStatus: {}
            },
            weddingDay: {
                date: formatDateIso(getRelativeDateObj(15)),
                pickupDate: formatDateIso(getRelativeDateObj(13)),
                returnDate: formatDateIso(getRelativeDateObj(16)),
                receptionStaffId: 2,
                makeup: { useService: true, staffId: 5, locationType: 'home_groom', travelDistanceKm: 25, extraServices: [] },
                photography: { useService: true, staffId: 1 },
                costumes: {
                    bride: { useService: true, items: [], notes: 'Váy đuôi cá', status: 'Chưa chuẩn bị' },
                    groom: { useService: true, items: [], notes: 'Vest trắng', status: 'Chưa chuẩn bị' },
                    bridesmaids: { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    groomsmen: { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' },
                    extraRentals: []
                },
                completionStatus: {}
            }
        },
        productHandoverInfo: {
            assignedStaffId: 4, // Hậu kỳ staff
            editedPhotoInfo: {
                returnDate: editReturnStr,
                originalPhotoLink: 'https://drive.google.com/drive/folders/demo-original-photos',
                editedPhotoLink: 'https://drive.google.com/drive/folders/demo-edited-photos',
                printPhotoLink: 'https://drive.google.com/drive/folders/demo-print-photos',
                selectedPhotos: demoEditedPhotos,
                extraEditedCount: 5 // 5 extra edited photos
            },
            printedProductInfo: {
                returnDate: printReturnStr,
                includedProducts: includedPrints,
                addedProducts: [],
                printSelections: {}
            },
            productHandoverStatus: 'Sửa OK (Chờ chọn, gửi in)',
            progressHistory: [
                { status: 'Chưa chụp', date: formatDateIso(getRelativeDateObj(-20)), user: 'Admin' },
                { status: 'Đã chụp (Chờ gửi ảnh gốc)', date: shootDateStr, user: 'Phó GĐ Hùng' },
                { status: 'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)', date: formatDateIso(getRelativeDateObj(-12)), user: 'Photo Tuấn' },
                { status: 'Đã chọn ảnh sửa (Chờ sửa)', date: formatDateIso(getRelativeDateObj(-10)), user: 'Sale Mai' },
                { status: 'Đã sửa (Chờ kiểm tra)', date: formatDateIso(getRelativeDateObj(-6)), user: 'Hậu kỳ Minh' },
                { status: 'Sửa OK (Chờ chọn, gửi in)', date: formatDateIso(getRelativeDateObj(-4)), user: 'Phó GĐ Hùng' }
            ]
        }
    };

    const { finalAmount } = calculateContractTotals([item], initialSurchargeRates);

    // --- PAYMENT HISTORY (realistic payments) ---
    const deposit = 5000000;
    const secondPayment = 10000000;
    const paymentHistory = [
        {
            id: 'pay-demo-1',
            date: formatDateIso(getRelativeDateObj(-20)),
            amount: deposit,
            method: 'Chuyển khoản (QR)',
            recipientId: 3, // Sale Mai
            notes: 'Đặt cọc giữ lịch chụp'
        },
        {
            id: 'pay-demo-2',
            date: shootDateStr,
            amount: secondPayment,
            method: 'Tiền mặt',
            recipientId: 2, // Lễ Tân Hà
            notes: 'Thanh toán ngày chụp'
        }
    ];

    const contractId = `S4.${formatDateForId(getRelativeDateObj(-20))}.01`;

    const contract: Contract = {
        id: contractId,
        creationDate: getRelativeDateObj(-20).toISOString(),
        customerInfo: {
            salutation: 'Chị',
            name: 'Nguyễn Thị Hồng Nhung & Trần Văn Đức',
            phone: '0987654321',
            address: 'Số 15, Phố Huế, Hoàn Kiếm, Hà Nội',
            source: 'Facebook'
        },
        items: [item],
        totalAmount: finalAmount + 500000 + 200000, // Before discounts
        totalDiscount: 700000,
        finalAmount: finalAmount,
        deposit: deposit,
        paymentSchedule: generatePaymentSchedule(finalAmount, deposit, [item], initialSurchargeRates, formatDateIso(getRelativeDateObj(-20))),
        paymentHistory: paymentHistory,
        status: 'Đang thực hiện',
        editHistory: [
            { date: getRelativeDateObj(-20).toISOString(), user: 'Sale Mai', team: 'Sale', field: 'Tạo hợp đồng', oldValue: '', newValue: 'Khởi tạo' },
            { date: getRelativeDateObj(-18).toISOString(), user: 'Sale Mai', team: 'Sale', field: 'Ngày chụp', oldValue: '', newValue: shootDateStr },
            { date: getRelativeDateObj(-15).toISOString(), user: 'Lễ Tân Hà', team: 'Lễ Tân', field: 'Nhân sự chụp', oldValue: '', newValue: 'Photo Tuấn, Makeup Loan' }
        ],
        cachedConfig: initialSurchargeRates,
        zaloGroup: {
            name: `${contractId} CD Hồng Nhung CR Văn Đức`,
            link: 'https://zalo.me/g/demo-group-link'
        }
    };

    return contract;
};

// --- ADDED PRINT PRODUCT TYPE (imported from types.ts) ---
type IncludedPrintProduct = {
    id: string;
    productId: string;
    name: string;
    quantity: number;
};

export const initialContracts: Contract[] = [];
// Để khôi phục demo contract, thay dòng trên bằng:
// export const initialContracts: Contract[] = [createComprehensiveDemoContract()];

