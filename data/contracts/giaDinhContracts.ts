
import { Contract } from '../../types';
import { generateContracts } from './contractGenerationUtils';
import { initialComboPackages } from '../pricing/comboPackages';
import { initialSurchargeRates } from '../settingsData';

// Generate standard background contracts
const generated = generateContracts('Gia đình', 2);

// --- DEMO DATA FOR SALARY TESTING (JAN 2026) ---
const g3Pkg = initialComboPackages.find(p => p.id === 'G3')!;
const g4Pkg = initialComboPackages.find(p => p.id === 'G4')!;

const demoContracts: Contract[] = [
    {
        id: 'G3.100126.99',
        creationDate: '2026-01-10T09:00:00Z',
        customerInfo: { salutation: 'Chị', name: 'Nguyễn Thị A (Test Lương)', phone: '0988888888', address: 'Hà Nội', source: 'Facebook' },
        items: [{
            id: 'item-g3-demo',
            type: 'Gói Combo',
            item: g3Pkg,
            quantity: 1,
            discountType: 'amount',
            discountValue: 0,
            priceAdjustments: [],
            // Cập nhật: Xác định rõ là Con gái nhỏ
            memberInfo: { numMembers: 3, members: [{ role: 'Bố' }, { role: 'Mẹ' }, { role: 'Con gái nhỏ' }] },
            shootDayInfo: {
                date: '2026-01-12',
                startTime: '08:00',
                endTime: '11:00',
                personnel: { Sale: 3, "Lễ Tân": 2, Photo: 4, Makeup: 5 }, // Thủy(Sale), Nghi(Rec), Biên(Photo), Sam(Makeup)
                concepts: [
                    { 
                        conceptId: 'C_GD_01', 
                        costumes: {
                            'member_0': { type: 'studio', items: [] },
                            'member_1': { type: 'studio', items: [] },
                            'member_2': { type: 'studio', items: [] }
                        }, 
                        makeupAssignments: { 
                            'member_1': { // Mẹ
                                enabled: true, 
                                staffId: 5, // Sam Nguyễn
                                layoutId: 'ML_GD_01'
                            },
                            'member_0': { enabled: false }, // Bố
                            'member_2': { enabled: true, staffId: 5, layoutId: 'customer_choice' } // Con gái nhỏ (Makeup nhẹ)
                        } 
                    }
                ],
                completionStatus: {
                    Photo: true, Makeup: true, Reception: true,
                    completedAt: { Photo: '2026-01-12T11:00:00Z', Makeup: '2026-01-12T08:00:00Z', Reception: '2026-01-12T11:30:00Z' },
                    completedBy: { Photo: 'Biên', Makeup: 'Sam', Reception: 'Nghi' }
                }
            },
            productHandoverInfo: {
                assignedStaffId: 4, // Biên edit
                editedPhotoInfo: { returnDate: '2026-01-20', extraEditedCount: 2 }, // 2 extra photos
                printedProductInfo: { returnDate: '2026-01-25', includedProducts: g3Pkg.productInfo.includedPrints, addedProducts: [] },
                productHandoverStatus: 'Bàn giao khách hàng ok'
            }
        }],
        totalAmount: g3Pkg.salePrice, // 3tr
        totalDiscount: 0,
        finalAmount: g3Pkg.salePrice,
        deposit: 500000, 
        paymentSchedule: [],
        paymentHistory: [
            { id: 'p1', date: '2026-01-10', amount: 500000, method: 'Chuyển khoản', recipientId: 3, notes: 'Đặt cọc' }, 
            { id: 'p2', date: '2026-01-25', amount: 2500000, method: 'Tiền mặt', recipientId: 2, notes: 'Thanh toán nốt' } 
        ],
        status: 'Hoàn thành',
        editHistory: [],
        cachedConfig: initialSurchargeRates,
        // --- ADDED FEEDBACK (BONUS) ---
        feedback: {
            rating: 5,
            comment: "Dịch vụ tuyệt vời! Biên chụp rất có tâm, Sam makeup xinh. Cả nhà rất ưng ý.",
            date: "2026-01-25",
            staffRatings: { 
                4: 5, // Biên (Photo) -> Bonus 50k
                5: 5, // Sam (Makeup) -> Bonus 50k
                2: 5  // Nghi (Lễ tân) -> Bonus 50k
            },
            staffComments: {
                4: "Nhiệt tình hướng dẫn dáng",
                5: "Makeup tự nhiên, nhẹ nhàng"
            }
        }
    },
    {
        id: 'G4.150126.99',
        creationDate: '2026-01-15T10:00:00Z',
        customerInfo: { salutation: 'Anh', name: 'Trần Văn B (Test Lương)', phone: '0977777777', address: 'Hà Nội', source: 'Zalo' },
        items: [{
            id: 'item-g4-demo',
            type: 'Gói Combo',
            item: g4Pkg,
            quantity: 1,
            discountType: 'amount',
            discountValue: 0,
            priceAdjustments: [],
            // Cập nhật: Xác định rõ là Con gái LỚN
            memberInfo: { numMembers: 4, members: [{ role: 'Bố' }, { role: 'Mẹ' }, { role: 'Con trai' }, { role: 'Con gái lớn' }] },
            shootDayInfo: {
                date: '2026-01-18',
                startTime: '13:00',
                endTime: '17:00',
                personnel: { Sale: 6, "Lễ Tân": 2, Photo: 1, Makeup: 1003 }, // Ngọc Anh(Sale), Nghi(Rec), Chiến(Photo), Niêm(Makeup-Freelancer)
                concepts: [
                    { 
                        conceptId: 'C_GD_01', 
                        costumes: {
                            'member_0': { type: 'studio', items: [] },
                            'member_1': { type: 'studio', items: [] },
                            'member_2': { type: 'studio', items: [] },
                            'member_3': { type: 'studio', items: [] }
                        }, 
                        makeupAssignments: { 
                            'member_1': { // Mẹ
                                enabled: true, 
                                staffId: 1003, // Niêm Niêm (ID 1003)
                                layoutId: 'ML_GD_01'
                            },
                            'member_0': { enabled: false }, // Bố
                            'member_2': { enabled: false }, // Con trai
                            'member_3': { // Con gái LỚN (Tính thêm 1 mặt makeup)
                                enabled: true,
                                staffId: 1003, // Niêm Niêm (ID 1003) -> Gán thêm vào đây để được tính thêm tiền
                                layoutId: 'ML_GD_03'
                            } 
                        } 
                    },
                    { 
                        conceptId: 'C_GD_02', 
                        costumes: {
                             'member_0': { type: 'studio', items: [] },
                             'member_1': { type: 'studio', items: [] },
                             'member_2': { type: 'studio', items: [] },
                             'member_3': { type: 'studio', items: [] }
                        }, 
                        makeupAssignments: { 
                            'member_1': { // Mẹ đổi layout
                                enabled: true, 
                                staffId: 1003, // Niêm Niêm
                                layoutId: 'ML_GD_02'
                            },
                             'member_0': { enabled: false },
                            'member_2': { enabled: false },
                            'member_3': { // Con gái lớn dặm lại
                                enabled: true,
                                staffId: 1003, // Niêm Niêm
                                layoutId: 'customer_choice'
                            }
                        } 
                    }
                ],
                completionStatus: {
                    Photo: true, Makeup: true, Reception: true,
                    completedAt: { Photo: '2026-01-18T17:00:00Z', Makeup: '2026-01-18T13:00:00Z', Reception: '2026-01-18T17:30:00Z' },
                    completedBy: { Photo: 'Chiến', Makeup: 'Niêm', Reception: 'Nghi' },
                    // Đánh dấu chi tiết từng người đã xong
                    detailStatus: {
                        'makeup_1003': true // Niêm Niêm đã xác nhận xong
                    }
                }
            },
            productHandoverInfo: {
                assignedStaffId: 1008, // Tân(Freelancer Photo) edit
                editedPhotoInfo: { returnDate: '2026-01-25', extraEditedCount: 0 },
                printedProductInfo: { returnDate: '2026-01-30', includedProducts: g4Pkg.productInfo.includedPrints, addedProducts: [] },
                productHandoverStatus: 'Bàn giao khách hàng ok'
            }
        }],
        totalAmount: g4Pkg.salePrice, // 4.6tr
        totalDiscount: 0,
        finalAmount: g4Pkg.salePrice,
        deposit: 500000, 
        paymentSchedule: [],
        paymentHistory: [
            { id: 'p3', date: '2026-01-15', amount: 500000, method: 'Chuyển khoản', recipientId: 6, notes: 'Đặt cọc' }, 
            { id: 'p4', date: '2026-01-30', amount: 4100000, method: 'Tiền mặt', recipientId: 2, notes: 'Thanh toán nốt' } 
        ],
        status: 'Hoàn thành',
        editHistory: [],
        cachedConfig: initialSurchargeRates,
        // --- ADDED FEEDBACK (PENALTY EXAMPLE) ---
        feedback: {
            rating: 1,
            comment: "Nhân viên Sale tư vấn không đúng giá, làm việc thiếu chuyên nghiệp.",
            date: "2026-01-30",
            staffRatings: { 
                6: 1 // Ngọc Anh (Sale) -> Penalty 100k
            },
            staffComments: {
                6: "Tư vấn sai giá combo, thái độ không tốt."
            }
        }
    }
];

export const giaDinhContracts: Contract[] = [...generated, ...demoContracts];
