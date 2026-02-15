
import {
    Contract, SelectedContractItem, ComboPackage, CustomerInfo, PaymentHistoryEntry,
    PaymentInstallment, StudioEventDayDetails, SelectedItemCostume, Staff, CostumeServiceSelection
} from '../../types';
import { initialComboPackages } from '../pricing/comboPackages';
import { calculateContractTotals, generatePaymentSchedule } from '../../utils/financialUtils';
import { initialSurchargeRates } from '../settingsData';
import { initialStaff } from '../personnelData';
import { initialSingleServices } from '../pricing/singleServices';

// --- CONFIGURATION FOR DEMO DATA ---
const STAFF_IDS = {
    SALE_LEADER: 3,   // Đặng Ngọc Thủy
    SALE_MEMBER: 6,   // Ngọc Anh
    RECEPTION: 2,     // Phạm Bảo Nghi
    PHOTO_DIRECTOR: 1, // Chiến
    PHOTO_MEMBER: 4,  // Biên
    PHOTO_FREE1: 1008, // Tân
    PHOTO_FREE2: 1009, // Trường
    MAKEUP_MEMBER: 5, // Sam
    MAKEUP_MEMBER2: 7, // Linh Trang (New Freelancer/Staff)
    MAKEUP_FREE1: 1003, // Niêm
    MAKEUP_FREE2: 1004, // Sam Free
};

// Staff Pool for random assignment
const PHOTO_POOL = [1, 4, 1008, 1009];
const MAKEUP_POOL = [5, 7, 1003, 1004];

const getRandomStaff = (pool: number[]) => pool[Math.floor(Math.random() * pool.length)];

// Helper to get formatted date in Dec 2025
const getDec2025Date = (day: number) => `2025-12-${String(day).padStart(2, '0')}`;

// REALISTIC NAMES FOR DEMO
const realisticNames = [
    { bride: 'Ngọc Thủy', groom: 'Trọng Chiến' },
    { bride: 'Minh Anh', groom: 'Văn Hùng' },
    { bride: 'Thu Hà', groom: 'Đức Mạnh' },
    { bride: 'Phương Thảo', groom: 'Tuấn Anh' },
    { bride: 'Hồng Nhung', groom: 'Quang Huy' },
    { bride: 'Thanh Trúc', groom: 'Hoàng Nam' },
    { bride: 'Bích Ngọc', groom: 'Văn Long' },
    { bride: 'Kim Chi', groom: 'Thanh Tùng' },
    { bride: 'Mai Hương', groom: 'Thế Anh' },
    { bride: 'Lan Phương', groom: 'Hải Đăng' }
];

export const generateDemoContracts2025 = (): Contract[] => {
    const contracts: Contract[] = [];
    
    // --- 1. CƯỚI STUDIO (15 HĐ) - Upsell Logic ---
    const weddingPackages = initialComboPackages.filter(p => p.category === 'Cưới Studio');
    
    for (let i = 0; i < 15; i++) {
        const pkg = weddingPackages[i % weddingPackages.length];
        const day = i + 1; 
        const dateStr = getDec2025Date(day);
        const contractId = `S${i+1}.122025.${String(i+1).padStart(2,'0')}`;
        
        // Random Upsell
        const hasUpsell = Math.random() > 0.3; // 70% chance upsell
        const upsellVay = hasUpsell && Math.random() > 0.5 ? 1500000 : 0;
        const upsellAnh = hasUpsell ? 600000 : 0;
        
        const saleStaff = i % 2 === 0 ? STAFF_IDS.SALE_LEADER : STAFF_IDS.SALE_MEMBER;
        const photoStaff = getRandomStaff(PHOTO_POOL);
        const makeupStaff = getRandomStaff(MAKEUP_POOL);
        
        // Feedback Logic (80% 5-star)
        // Logic: Contracts 1, 3, 5 get 5 stars. Contract 2 gets 1 star.
        let rating = 4;
        if (i % 3 === 0) rating = 5;
        if (i === 1) rating = 1; // 1 Penalty case
        
        // Use realistic names cycling through the list
        const names = realisticNames[i % realisticNames.length];
        
        const contract = createBaseContract(
            contractId, 
            pkg, 
            dateStr, 
            saleStaff, 
            photoStaff, 
            makeupStaff, 
            rating,
            upsellVay,
            upsellAnh,
            names.bride, // Use specific bride name
            names.groom  // Use specific groom name
        );
        contracts.push(contract);
    }
    
    // --- 2. GIA ĐÌNH (5 HĐ) ---
    const familyPkg = initialComboPackages.find(p => p.category === 'Gia đình')!;
    for (let i = 0; i < 5; i++) {
        const day = 16 + i;
        const contractId = `GD.122025.${String(i+1).padStart(2,'0')}`;
        const photoStaff = getRandomStaff(PHOTO_POOL);
        const makeupStaff = getRandomStaff(MAKEUP_POOL);
         // Feedback Logic (80% 5-star)
        const has5Star = Math.random() < 0.8;
        const rating = has5Star ? 5 : 4;

        contracts.push(createBaseContract(
            contractId, familyPkg, getDec2025Date(day), STAFF_IDS.SALE_LEADER, photoStaff, makeupStaff, rating, 0, 0, `Gia đình ${realisticNames[i].bride}`, ''
        ));
    }
    
    // --- 3. SINH NHẬT (10 HĐ) ---
    const bdayPkg = initialComboPackages.find(p => p.category === 'Sinh Nhật')!;
    for (let i = 0; i < 10; i++) {
        const day = 1 + (i*2); // Spread out
        const contractId = `SN.122025.${String(i+1).padStart(2,'0')}`;
        const photoStaff = getRandomStaff(PHOTO_POOL);
        const makeupStaff = getRandomStaff(MAKEUP_POOL);
        const has5Star = Math.random() < 0.8;
        const rating = has5Star ? 5 : 4;

        contracts.push(createBaseContract(
            contractId, bdayPkg, getDec2025Date(day), STAFF_IDS.SALE_MEMBER, photoStaff, makeupStaff, rating, 0, 0, `Bé ${realisticNames[i].bride}`, ''
        ));
    }
    
    // --- 4. BABY (5 HĐ) ---
    const babyPkg = initialComboPackages.find(p => p.category === 'Baby')!;
    for (let i = 0; i < 5; i++) {
        const day = 5 + i; 
        const contractId = `BB.122025.${String(i+1).padStart(2,'0')}`;
        const photoStaff = getRandomStaff(PHOTO_POOL);
        const makeupStaff = getRandomStaff(MAKEUP_POOL);
        const has5Star = Math.random() < 0.8;
        const rating = has5Star ? 5 : 4;

        contracts.push(createBaseContract(
            contractId, babyPkg, getDec2025Date(day), STAFF_IDS.SALE_LEADER, photoStaff, makeupStaff, rating, 0, 0, `Mẹ ${realisticNames[i].bride}`, ''
        ));
    }

    return contracts;
};

// Generic generator for other categories
export const generateContracts = (category: string, count: number): Contract[] => {
    const contracts: Contract[] = [];
    const pkg = initialComboPackages.find(p => p.category === category) || initialComboPackages[0];
    const categoryCode = category.split(' ').map(w => w[0]).join('').toUpperCase();
    
    for (let i = 0; i < count; i++) {
        const id = `${categoryCode}.GEN.${String(i + 1).padStart(2, '0')}`;
        const date = `2025-10-${String((i % 28) + 1).padStart(2, '0')}`;
        
        contracts.push(createBaseContract(
            id,
            pkg,
            date,
            STAFF_IDS.SALE_MEMBER, 
            STAFF_IDS.PHOTO_MEMBER, 
            STAFF_IDS.MAKEUP_MEMBER,
            5, // rating
            0,
            0,
            `Khách ${category} ${i + 1}`,
            `CR ${i + 1}`
        ));
    }
    return contracts;
};

// --- NEW FUNCTION: Generate a Single Comprehensive Demo Wedding Contract ---
export const generateDemoWeddingContract = (): Contract => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    
    // Dates
    const shootDate = new Date(now); shootDate.setDate(now.getDate() + 2);
    const engDate = new Date(now); engDate.setDate(now.getDate() + 5);
    const wedDate = new Date(now); wedDate.setDate(now.getDate() + 10);
    
    const shootDateStr = shootDate.toISOString().split('T')[0];
    const engDateStr = engDate.toISOString().split('T')[0];
    const wedDateStr = wedDate.toISOString().split('T')[0];

    // IDs
    const contractId = `S4.DEMO.${now.getTime().toString().slice(-4)}`;
    const pkg = initialComboPackages.find(p => p.id === 'S4') || initialComboPackages[0]; // Studio 04
    
    // Find Extra Service: Makeup Mom
    const makeupMomService = initialSingleServices.find(s => s.name.includes('Mẹ')) || initialSingleServices[0];
    
    // --- CALCULATE UPGRADE FEE FOR DEMO ---
    const dressPrice = 5000000;
    const dressLimit = 3500000; // Limit for S4 (from comboPackages data)
    const upgradeAmount = dressPrice - dressLimit;
    
    const priceAdjustments = [];
    if (upgradeAmount > 0) {
        priceAdjustments.push({
            amount: upgradeAmount,
            reason: `Nâng cấp Váy Cưới: Váy Cưới Luxury Đuôi Cá 2025 (+${(upgradeAmount).toLocaleString('vi-VN')}đ/cái)`
        });
    }

    // Base Item
    const mainItem: SelectedContractItem = {
        id: `item-${contractId}`,
        type: 'Gói Combo',
        item: pkg,
        quantity: 1,
        discountType: 'amount',
        discountValue: 0,
        priceAdjustments: priceAdjustments, // Added Upgrade Fee here!
        memberInfo: { 
            brideName: 'Ngọc Thủy', // Standardized Name
            bridePhone: '0999888777', 
            groomName: 'Trọng Chiến', // Standardized Name
            groomPhone: '0911222333',
            brideAddress: 'Hà Nội',
            groomAddress: 'Thái Nguyên'
        },
        shootDayInfo: {
            date: shootDateStr,
            startTime: '08:30',
            endTime: '12:00',
            personnel: { 
                Sale: STAFF_IDS.SALE_MEMBER, 
                "Lễ Tân": STAFF_IDS.RECEPTION, 
                Photo: STAFF_IDS.PHOTO_MEMBER, 
                Makeup: STAFF_IDS.MAKEUP_MEMBER 
            },
            concepts: [
                { 
                    conceptId: 'custom', 
                    customConceptDescription: 'Concept Hàn Quốc',
                    costumes: {}, 
                    makeupAssignments: {
                        'bride': { enabled: true, staffId: STAFF_IDS.MAKEUP_MEMBER, layoutId: 'ML_CS_01' }
                    } 
                }
            ],
            completionStatus: {}
        },
        studioWeddingDetails: {
            engagementDay: {
                date: engDateStr,
                pickupDate: engDateStr, 
                returnDate: engDateStr,
                receptionStaffId: STAFF_IDS.RECEPTION,
                makeup: { 
                    useService: true, 
                    staffId: STAFF_IDS.MAKEUP_MEMBER, 
                    locationType: 'home_bride',
                    startTime: '06:00',
                    endTime: '08:00',
                    travelDistanceKm: 15,
                    extraServices: [] 
                },
                photography: { 
                    useService: true, 
                    staffId: STAFF_IDS.PHOTO_FREE1, 
                    locationType: 'groom_to_bride',
                    startTime: '08:00',
                    endTime: '11:00',
                    travelDistanceKm: 20
                },
                costumes: { 
                    bride: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    groom: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    bridesmaids: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    groomsmen: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    extraRentals: [] 
                }
            },
            weddingDay: {
                date: wedDateStr,
                pickupDate: wedDateStr, 
                returnDate: wedDateStr,
                receptionStaffId: STAFF_IDS.RECEPTION,
                makeup: { 
                    useService: true, 
                    staffId: STAFF_IDS.MAKEUP_MEMBER, 
                    locationType: 'home_bride',
                    startTime: '05:00',
                    endTime: '07:00',
                    travelDistanceKm: 15,
                    extraServices: [
                        {
                            id: 'ex-mk-1',
                            serviceId: makeupMomService.id,
                            locationType: 'sync',
                            target: 'bride_mother',
                            quantity: 1,
                            staffId: STAFF_IDS.MAKEUP_MEMBER
                        }
                    ] 
                },
                photography: { 
                    useService: true, 
                    staffId: STAFF_IDS.PHOTO_DIRECTOR, 
                    locationType: 'groom_to_bride',
                    startTime: '07:00',
                    endTime: '12:00',
                    travelDistanceKm: 20
                },
                costumes: { 
                    bride: { 
                        useService: true, 
                        items: [
                            {
                                inventoryItemId: 'VCSS01', // ID from inventoryData
                                variantId: 'VCSS01-S-1',
                                name: 'Váy Cưới Luxury Đuôi Cá 2025',
                                size: 'S',
                                quantity: 1,
                                rentalPrice: dressPrice,
                                status: 'Chưa chuẩn bị',
                                source: 'bride'
                            }
                        ], 
                        notes: '', 
                        status: 'Chưa chuẩn bị' 
                    }, 
                    groom: { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    bridesmaids: { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    groomsmen: { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' }, 
                    extraRentals: [] 
                }
            }
        },
        productHandoverInfo: {
            assignedStaffId: STAFF_IDS.PHOTO_MEMBER, // Photo edits
            editedPhotoInfo: { 
                returnDate: new Date(shootDate.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], 
                extraEditedCount: 0 
            },
            printedProductInfo: { 
                includedProducts: pkg.productInfo.includedPrints, 
                addedProducts: [],
                returnDate: new Date(wedDate.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            },
            productHandoverStatus: 'Chờ chọn ảnh sửa'
        }
    };
    
    const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals([mainItem], initialSurchargeRates);
    const deposit = 2000000;
    
    // Schedule
    const paymentSchedule = generatePaymentSchedule(finalAmount, deposit, [mainItem], initialSurchargeRates, todayStr);

    return {
        id: contractId,
        creationDate: new Date().toISOString(),
        customerInfo: { 
            name: 'Ngọc Thủy', // Standardized Name
            phone: '0999999999', 
            address: 'Hà Nội', 
            source: 'Facebook', 
            salutation: 'Chị' // Changed to Chị
        },
        items: [mainItem],
        totalAmount,
        totalDiscount,
        finalAmount,
        deposit,
        paymentSchedule,
        paymentHistory: [
             { 
                 id: `p1-${contractId}`, 
                 date: todayStr, 
                 amount: deposit, 
                 method: 'Chuyển khoản (QR)', 
                 recipientId: STAFF_IDS.SALE_MEMBER, 
                 notes: 'Đặt cọc giữ lịch',
                 proofImageUrl: 'https://via.placeholder.com/150?text=Bill'
            }
        ],
        status: 'Đang thực hiện',
        editHistory: [
            {
                date: new Date().toISOString(),
                user: 'System',
                team: 'System',
                field: 'Tạo mới (Demo)',
                oldValue: '',
                newValue: 'Khởi tạo dữ liệu mẫu'
            }
        ],
        cachedConfig: initialSurchargeRates,
        zaloGroup: { name: `${contractId} CD Ngoc Thuy CR Trong Chien`, link: '' } // Standardized
    };
};

// Helper to create contract structure
const createBaseContract = (
    id: string, 
    pkg: ComboPackage, 
    date: string, 
    saleId: number, 
    photoId: number, 
    makeupId: number, 
    rating: number,
    upsellVay: number,
    upsellAnh: number,
    custName: string,
    groomName: string
): Contract => {
    
    const priceAdjustments = [];
    if (upsellVay > 0) priceAdjustments.push({ amount: upsellVay, reason: 'Nâng cấp váy cưới' });
    if (upsellAnh > 0) priceAdjustments.push({ amount: upsellAnh, reason: 'In thêm ảnh' });
    
    const totalUpsell = upsellVay + upsellAnh;
    
    // Mock Item
    const item: SelectedContractItem = {
        id: `item-${id}`,
        type: 'Gói Combo',
        item: pkg,
        quantity: 1,
        discountType: 'amount',
        discountValue: 0,
        priceAdjustments: priceAdjustments,
        memberInfo: { brideName: custName, groomName: groomName },
        shootDayInfo: {
            date: date,
            startTime: '08:00',
            endTime: '12:00',
            personnel: { Sale: saleId, "Lễ Tân": STAFF_IDS.RECEPTION, Photo: photoId, Makeup: makeupId },
            concepts: [{ conceptId: 'custom', customConceptDescription: 'Demo Concept', costumes: {}, makeupAssignments: {} }],
            completionStatus: {
                Photo: true, Makeup: true, Reception: true,
                completedAt: { Photo: date, Makeup: date, Reception: date },
                completedBy: { Photo: 'System', Makeup: 'System', Reception: 'System' }
            }
        },
        productHandoverInfo: {
            assignedStaffId: photoId, // Photographer edits
            editedPhotoInfo: { returnDate: date, extraEditedCount: 0 },
            printedProductInfo: { 
                returnDate: date, 
                includedProducts: pkg.productInfo.includedPrints, 
                addedProducts: upsellAnh > 0 ? [{id: 'add-1', productId: 'PP01', name: 'Ảnh thêm', price: upsellAnh, quantity: 1}] : [] 
            },
            productHandoverStatus: 'Bàn giao khách hàng ok'
        }
    };
    
    // Studio details for Wedding only
    if (pkg.category === 'Cưới Studio') {
        const defaultCostumeState: CostumeServiceSelection = { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' };
        
        item.studioWeddingDetails = {
            engagementDay: {
                date: date, // Same day for demo simplicity
                pickupDate: date, returnDate: date,
                receptionStaffId: STAFF_IDS.RECEPTION,
                makeup: { useService: true, staffId: makeupId, extraServices: [], locationType: 'studio' },
                photography: { useService: true, staffId: photoId, locationType: 'groom_home' },
                costumes: { 
                    bride: { ...defaultCostumeState }, 
                    groom: { ...defaultCostumeState }, 
                    bridesmaids: { ...defaultCostumeState }, 
                    groomsmen: { ...defaultCostumeState }, 
                    extraRentals: [] 
                }
            },
            weddingDay: {
                date: date,
                pickupDate: date, returnDate: date,
                receptionStaffId: STAFF_IDS.RECEPTION,
                makeup: { useService: true, staffId: makeupId, extraServices: [], locationType: 'studio' },
                photography: { useService: true, staffId: photoId, locationType: 'groom_home' },
                costumes: { 
                    bride: { ...defaultCostumeState }, 
                    groom: { ...defaultCostumeState }, 
                    bridesmaids: { ...defaultCostumeState }, 
                    groomsmen: { ...defaultCostumeState }, 
                    extraRentals: [] 
                }
            }
        }
    }

    const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals([item], initialSurchargeRates);

    // --- IMPORTANT: GENERATE STAFF RATINGS ---
    // This allows the Bonus/Penalty system to correctly attribute the rating to specific staff
    const staffRatings: Record<number, number> = {};
    const staffComments: Record<number, string> = {};

    if (rating === 5 || rating === 1) {
        // Assign rating to all involved staff for demo purposes
        if (saleId) staffRatings[saleId] = rating;
        if (photoId) staffRatings[photoId] = rating;
        if (makeupId) staffRatings[makeupId] = rating;
        if (STAFF_IDS.RECEPTION) staffRatings[STAFF_IDS.RECEPTION] = rating;

        if (rating === 5) {
            staffComments[photoId] = "Chụp hình quá có tâm!";
            staffComments[makeupId] = "Makeup xinh xỉu";
        }
        if (rating === 1) {
            staffComments[saleId] = "Tư vấn không đúng sự thật";
        }
    }

    // Determine Zalo Group Suffix using template logic (Simulated)
    // Note: This helper is for demo data generation, using hardcoded templates for consistency
    const suffix = pkg.category === 'Cưới Studio' ? `CD ${custName} CR ${groomName}` : `${pkg.category} ${custName}`;

    return {
        id: id,
        creationDate: '2025-11-20T09:00:00Z', // Created in Nov
        customerInfo: { name: custName, phone: '0900000000', address: 'Hà Nội', source: 'Facebook', salutation: 'Anh' },
        items: [item],
        totalAmount,
        totalDiscount,
        finalAmount,
        deposit: 1000000,
        paymentSchedule: [],
        paymentHistory: [
             { id: `p1-${id}`, date: '2025-11-20', amount: 1000000, method: 'Chuyển khoản', recipientId: saleId, notes: 'Cọc' },
             { id: `p2-${id}`, date: date, amount: finalAmount - 1000000, method: 'Tiền mặt', recipientId: STAFF_IDS.RECEPTION, notes: 'Thanh toán hết' }
        ],
        status: 'Hoàn thành',
        editHistory: [],
        cachedConfig: initialSurchargeRates,
        feedback: { 
            rating: rating, 
            comment: rating === 5 ? 'Ekip quá tuyệt vời, rất hài lòng!' : (rating === 1 ? 'Thất vọng về dịch vụ.' : 'Tốt'), 
            date: date,
            staffRatings: staffRatings, // Populated!
            staffComments: staffComments
        },
        // *** ENFORCE ID PREFIX IN ZALO GROUP NAME FOR DEMO DATA TOO ***
        zaloGroup: { name: `${id} ${suffix}`, link: '' }
    };
};
