

import { ComboPackage } from '../../types';

// The key for localStorage
const PACKAGES_STORAGE_KEY = 'ss-pro-app-comboPackages';

// --- Cưới Studio Packages ---
const cuoiStudioPackages: ComboPackage[] = [
    {
        id: 'S1',
        category: 'Cưới Studio',
        name: 'Studio 01',
        description: 'Chụp ảnh cưới tại Studio cơ bản',
        salePrice: 3000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3, concepts: 1, costumes: 1 },
        productInfo: {
            editedPhotos: 3,
            includedPrints: [
                { id: 'print1', productId: 'PP04', name: 'Ảnh để bàn 20x30 8K mờ Bọc cạnh bạc', quantity: 1 },
                { id: 'print2', productId: 'PP01', name: 'Ảnh phóng 60x90 8K mờ Bọc cạnh bạc', quantity: 2 },
            ]
        },
        eventDays: {}
    },
    {
        id: 'S2',
        category: 'Cưới Studio',
        name: 'Studio 02',
        description: 'Chụp ảnh cưới Studio nâng cao',
        originalPrice: 5600000,
        salePrice: 5200000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 4.5, concepts: 2, costumes: 2, },
        productInfo: {
            editedPhotos: 9,
            includedPrints: [
                { id: 'print1', productId: 'PP04', name: 'Ảnh để bàn 20x30 8K mờ Bọc cạnh bạc', quantity: 2 },
                { id: 'print2', productId: 'PP05', name: 'Ảnh khung nhỏ treo tường 15x21 8K siêu trong khung NK3(A,B,C,D)', quantity: 5 },
                { id: 'print3', productId: 'PP01', name: 'Ảnh phóng 60x90 8K mờ Bọc cạnh bạc', quantity: 2 },
            ]
        },
        eventDays: { 
            wedding: { 
                photography: false, 
                makeupSessions: 1, 
                makeupLocation: 'Tại studio', 
                brideDress: 1, 
                groomSuit: 1,
                maxBrideDressValue: 2000000 // 2 triệu
            } 
        }
    },
    {
        id: 'S3',
        category: 'Cưới Studio',
        name: 'Studio 03',
        description: 'Gói chụp Studio và ngày Ăn hỏi/Cưới',
        originalPrice: 7500000,
        salePrice: 6300000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 5, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 12,
            includedPrints: [
                { id: 'print1', productId: 'PP04', name: 'Ảnh để bàn 20x30 8K mờ Bọc cạnh bạc', quantity: 2 },
                { id: 'print2', productId: 'PP05', name: 'Ảnh khung nhỏ treo tường 15x21 8K siêu trong khung NK3(A,B,C,D)', quantity: 8 },
                { id: 'print3', productId: 'PP01', name: 'Ảnh phóng 60x90 8K mờ Bọc cạnh bạc', quantity: 2 },
            ]
        },
        eventDays: {
            engagement: { photography: false, makeupSessions: 1, makeupLocation: 'Tại studio', maxTravelDistance: 0, brideAoDai: 1, groomAoDai: 1, groomsmenAoDai: 5, bridesmaidsAoDai: 5 },
            wedding: { 
                photography: false, 
                makeupSessions: 1, 
                makeupLocation: 'Tại studio', 
                maxTravelDistance: 0, 
                brideDress: 1, 
                groomSuit: 1,
                maxBrideDressValue: 3000000 // 3 triệu
            }
        }
    },
    {
        id: 'S4',
        category: 'Cưới Studio',
        name: 'Studio 04',
        description: 'Gói chụp Studio cao cấp kèm ngày lễ',
        originalPrice: 9000000,
        salePrice: 7600000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 5, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 14,
            includedPrints: [
                { id: 'print1', productId: 'PP04', name: 'Ảnh để bàn 20x30 8K mờ Bọc cạnh bạc', quantity: 2 },
                { id: 'print2', productId: 'PP05', name: 'Ảnh khung nhỏ treo tường 15x21 8K siêu trong khung NK3(A,B,C,D)', quantity: 10 },
                { id: 'print3', productId: 'PP02', name: 'Ảnh phóng 60x90 8K siêu trong Bọc cạnh bạc', quantity: 2 },
            ]
        },
        eventDays: {
            engagement: { photography: false, makeupSessions: 1, makeupLocation: 'Tại nhà', maxTravelDistance: 15, brideAoDai: 1, groomAoDai: 1, groomsmenAoDai: 7, bridesmaidsAoDai: 7 },
            wedding: { 
                photography: false, 
                makeupSessions: 1, 
                makeupLocation: 'Tại nhà', 
                maxTravelDistance: 15, 
                brideDress: 1, 
                groomSuit: 1,
                maxBrideDressValue: 3500000 // 3.5 triệu
            }
        }
    },
    {
        id: 'S5',
        category: 'Cưới Studio',
        name: 'Studio 05',
        description: 'Gói chụp Studio VIP kèm ngày lễ',
        originalPrice: 12000000,
        salePrice: 9900000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 7, concepts: 3, costumes: 3 },
        productInfo: {
            editedPhotos: 20,
            includedPrints: [
                { id: 'print1', productId: 'PP14', name: 'Ảnh để bàn 20x30 8K siêu trong khung AL1(A,B,C,D)', quantity: 2 },
                { id: 'print2', productId: 'PP05', name: 'Ảnh khung nhỏ treo tường 15x21 8K siêu trong khung NK3(A,B,C,D)', quantity: 10 },
                { id: 'print3', productId: 'PP16', name: 'Ảnh phóng 60x90 8K Ultra Siêu phẳng khung AL1(A,B,C,D)', quantity: 2 },
            ]
        },
        eventDays: {
            engagement: { photography: false, makeupSessions: 1, makeupLocation: 'Tại nhà', maxTravelDistance: 20, brideAoDai: 1, groomAoDai: 1, groomsmenAoDai: 7, bridesmaidsAoDai: 7 },
            wedding: { 
                photography: false, 
                makeupSessions: 1, 
                makeupLocation: 'Tại nhà', 
                maxTravelDistance: 20, 
                brideDress: 1, 
                groomSuit: 1,
                maxBrideDressValue: 4500000 // 4.5 triệu
            }
        }
    },
    {
        id: 'S6',
        category: 'Cưới Studio',
        name: 'Studio 06',
        description: 'Gói chụp Studio Super VIP',
        originalPrice: 18000000,
        salePrice: 15000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 7, concepts: 3, costumes: 3 },
        productInfo: {
            editedPhotos: 25,
            includedPrints: [
                { id: 'print1', productId: 'PP14', name: 'Ảnh để bàn 20x30 8K siêu trong khung AL1(A,B,C,D)', quantity: 2 },
                { id: 'print2', productId: 'PP05', name: 'Ảnh khung nhỏ treo tường 15x21 8K siêu trong khung NK3(A,B,C,D)', quantity: 12 },
                { id: 'print3', productId: 'PP16', name: 'Ảnh phóng 60x90 8K Ultra Siêu phẳng khung AL1(A,B,C,D)', quantity: 2 },
                { id: 'print4', productId: 'PP19', name: 'Ảnh phóng 60x120 8K Ultra Siêu phẳng khung AL1(A,B,C,D)', quantity: 1 },
            ]
        },
        eventDays: {
            engagement: { photography: false, makeupSessions: 2, makeupLocation: 'Tại nhà', maxTravelDistance: 30, brideAoDai: 1, groomAoDai: 1, groomsmenAoDai: 9, bridesmaidsAoDai: 9 },
            wedding: { 
                photography: false, 
                makeupSessions: 2, 
                makeupLocation: 'Tại nhà', 
                maxTravelDistance: 30, 
                brideDress: 1, 
                groomSuit: 1,
                maxBrideDressValue: 5000000 // 5 triệu
            }
        }
    }
];

// --- Baby Packages ---
const babyPackages: ComboPackage[] = [
    {
        id: 'B1', category: 'Baby', name: 'Baby 1', description: 'Makeup làm tóc theo concept', salePrice: 700000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 0.5, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 5, includedPrints: [{ id: 'print_baby_b1_1', productId: 'PP06', name: 'Ảnh để bàn 15x21 8K mờ Bọc cạnh bạc', quantity: 1 }] }
    },
    {
        id: 'B2', category: 'Baby', name: 'Baby 2', description: 'Makeup làm tóc theo concept', salePrice: 1000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 1, concepts: 2, costumes: 2 },
        productInfo: { editedPhotos: 8, includedPrints: [{ id: 'print_baby_b2_1', productId: 'PP06', name: 'Ảnh để bàn 15x21 8K mờ Bọc cạnh bạc', quantity: 1 }] }
    },
    {
        id: 'B3', category: 'Baby', name: 'Baby 3', description: 'Makeup làm tóc theo concept', salePrice: 1500000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 1, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 10,
            includedPrints: [
                { id: 'print_baby_b3_1', productId: 'PP06', name: 'Ảnh để bàn 15x21 8K mờ Bọc cạnh bạc', quantity: 1 },
                { id: 'print_baby_b3_2', productId: 'PP07', name: 'Ảnh phóng 40x60 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    },
    {
        id: 'B4', category: 'Baby', name: 'Baby 4', description: 'Makeup làm tóc theo concept', salePrice: 1900000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 1, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 12,
            includedPrints: [
                { id: 'print_baby_b4_1', productId: 'PP08', name: 'Ảnh để bàn 20x30 8K siêu trong Bọc cạnh bạc', quantity: 1 },
                { id: 'print_baby_b4_2', productId: 'PP09', name: 'Ảnh phóng 50x75 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    },
    {
        id: 'B5', category: 'Baby', name: 'Baby 5', description: 'Makeup làm tóc theo concept', salePrice: 2500000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 1.5, concepts: 3, costumes: 3 },
        productInfo: {
            editedPhotos: 15,
            includedPrints: [
                { id: 'print_baby_b5_1', productId: 'PP14', name: 'Ảnh để bàn 20x30 8K siêu trong khung AL1(A,B,C,D)', quantity: 1 },
                { id: 'print_baby_b5_2', productId: 'PP11', name: 'Ảnh phóng 50x75 8K siêu trong khung AL1(A,B,C,D)', quantity: 1 }
            ]
        }
    }
];

// --- Gia đình Packages ---
const giaDinhPackages: ComboPackage[] = [
    {
        id: 'G1', category: 'Gia đình', name: 'Gia Đình 1', description: 'Makeup làm tóc cho các thành viên nữ ( các bé trang điểm nhẹ)', salePrice: 1800000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 2.7, concepts: 1, costumes: 1, maxMembers: 3 },
        productInfo: { editedPhotos: 8, includedPrints: [{ id: 'gd1_1', productId: 'PP06', name: 'Ảnh để bàn 15x21 8K mờ Bọc cạnh bạc', quantity: 1 }] }
    },
    {
        id: 'G2', category: 'Gia đình', name: 'Gia Đình 2', description: 'Makeup làm tóc cho các thành viên nữ ( các bé trang điểm nhẹ)', salePrice: 2300000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 2.7, concepts: 1, costumes: 1, maxMembers: 4 },
        productInfo: {
            editedPhotos: 12,
            includedPrints: [
                { id: 'gd2_1', productId: 'PP06', name: 'Ảnh để bàn 15x21 8K mờ Bọc cạnh bạc', quantity: 1 },
                { id: 'gd2_2', productId: 'PP07', name: 'Ảnh phóng 40x60 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    },
    {
        id: 'G3', category: 'Gia đình', name: 'Gia Đình 3', description: 'Makeup làm tóc cho các thành viên nữ ( các bé trang điểm nhẹ)', salePrice: 3000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 2.7, concepts: 1, costumes: 1, maxMembers: 5 },
        productInfo: {
            editedPhotos: 15,
            includedPrints: [
                { id: 'gd3_1', productId: 'PP08', name: 'Ảnh để bàn 20x30 8K siêu trong Bọc cạnh bạc', quantity: 1 },
                { id: 'gd3_2', productId: 'PP09', name: 'Ảnh phóng 50x75 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    },
    {
        id: 'G4', category: 'Gia đình', name: 'Gia Đình 4', description: 'Makeup làm tóc cho các thành viên nữ ( các bé trang điểm nhẹ)', salePrice: 4600000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3.7, concepts: 2, costumes: 2, maxMembers: 7 },
        productInfo: {
            editedPhotos: 10,
            includedPrints: [
                { id: 'gd4_1', productId: 'PP08', name: 'Ảnh để bàn 20x30 8K siêu trong Bọc cạnh bạc', quantity: 1 },
                { id: 'gd4_2', productId: 'PP02', name: 'Ảnh phóng 60x90 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    },
    {
        id: 'G5', category: 'Gia đình', name: 'Gia Đình 5', description: 'Makeup làm tóc cho các thành viên nữ ( các bé trang điểm nhẹ)', salePrice: 7200000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3.7, concepts: 2, costumes: 2, maxMembers: 10 },
        productInfo: {
            editedPhotos: 10,
            includedPrints: [
                { id: 'gd5_1', productId: 'PP07', name: 'Ảnh phóng 40x60 8K siêu trong Bọc cạnh bạc', quantity: 1 },
                { id: 'gd5_2', productId: 'PP12', name: 'Ảnh phóng 70x110 8K siêu trong khung Q1', quantity: 1 }
            ]
        }
    },
    {
        id: 'G6', category: 'Gia đình', name: 'Gia Đình 6', description: 'Makeup làm tóc cho các thành viên nữ ( các bé trang điểm nhẹ)', salePrice: 12000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3.7, concepts: 2, costumes: 2, maxMembers: 15 },
        productInfo: {
            editedPhotos: 10,
            includedPrints: [
                { id: 'gd6_1', productId: 'PP17', name: 'Ảnh Phóng 100x150 8K Ultra Siêu phẳng khung Q4(A,B,C,D)', quantity: 1 },
                { id: 'gd6_2', productId: 'PP02', name: 'Ảnh phóng 60x90 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    }
];

// --- Sinh Nhat Packages ---
const sinhNhatPackages: ComboPackage[] = [
    {
        id: 'N1', category: 'Sinh Nhật', name: 'Sinh nhật 1', description: 'Makeup làm tóc theo concept', salePrice: 800000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 2.5, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 5, includedPrints: [] }
    },
    {
        id: 'N2', category: 'Sinh Nhật', name: 'Sinh nhật 2', description: 'Makeup làm tóc theo concept', salePrice: 1000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 10, includedPrints: [] }
    },
    {
        id: 'N3', category: 'Sinh Nhật', name: 'Sinh nhật 3', description: 'Makeup làm tóc theo concept', salePrice: 1500000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3.5, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 15,
            includedPrints: [
                { id: 'print_n3_1', productId: 'PP08', name: 'Ảnh để bàn 20x30 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    }
];

// --- Bầu Packages ---
const bauPackages: ComboPackage[] = [
    {
        id: 'A1', category: 'Bầu', name: 'Bầu 1', description: 'Makeup làm tóc theo concept', salePrice: 1000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 2.5, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 5, includedPrints: [] }
    },
    {
        id: 'A2', category: 'Bầu', name: 'Bầu 2', description: 'Makeup làm tóc theo concept', salePrice: 1200000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 10, includedPrints: [] }
    },
    {
        id: 'A3', category: 'Bầu', name: 'Bầu 3', description: 'Makeup làm tóc theo concept', salePrice: 1700000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3.5, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 15,
            includedPrints: [
                { id: 'print_a3_1', productId: 'PP08', name: 'Ảnh để bàn 20x30 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    }
];

// --- Concept Packages ---
const conceptPackages: ComboPackage[] = [
    {
        id: 'C1', category: 'Concept', name: 'Concept 1', description: 'Makeup làm tóc theo concept', salePrice: 1300000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 2.5, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 5, includedPrints: [] }
    },
    {
        id: 'C2', category: 'Concept', name: 'Concept 2', description: 'Makeup làm tóc theo concept', salePrice: 1500000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3, concepts: 1, costumes: 1 },
        productInfo: { editedPhotos: 10, includedPrints: [] }
    },
    {
        id: 'C3', category: 'Concept', name: 'Concept 3', description: 'Makeup làm tóc theo concept', salePrice: 2300000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        shootInfo: { duration: 3.5, concepts: 2, costumes: 2 },
        productInfo: {
            editedPhotos: 15,
            includedPrints: [
                { id: 'print_c3_1', productId: 'PP08', name: 'Ảnh để bàn 20x30 8K siêu trong Bọc cạnh bạc', quantity: 1 }
            ]
        }
    }
];


// --- Kỷ yếu Packages ---
const kyYeuPackages: ComboPackage[] = [
    {
        id: 'K1', category: 'Kỷ yếu', name: 'Kỷ yếu 1', salePrice: 1200000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        description: 'Bao gồm Makeup & Chụp ảnh.',
        shootInfo: { duration: 5 },
        productInfo: { editedPhotos: 0, includedPrints: [] }
    },
    {
        id: 'K2', category: 'Kỷ yếu', name: 'Kỷ yếu 2', salePrice: 1500000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        description: 'Bao gồm Makeup & Chụp ảnh.',
        shootInfo: { duration: 5 },
        productInfo: { editedPhotos: 10, includedPrints: [] }
    },
    {
        id: 'K3', category: 'Kỷ yếu', name: 'Kỷ yếu 3', salePrice: 2000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        description: 'Bao gồm Makeup & Chụp ảnh.',
        shootInfo: { duration: 6.5 },
        productInfo: { editedPhotos: 20, includedPrints: [] }
    },
    {
        id: 'KV', category: 'Kỷ yếu', name: 'Kỷ yếu VIP', salePrice: 3000000,
        involvedTeams: ['Sale', 'Lễ Tân', 'Makeup', 'Photo'],
        description: 'Trang phục áo dài, take care makeup trong suốt buổi chụp. Không giới hạn thời gian.',
        shootInfo: { duration: 8 },
        productInfo: {
            editedPhotos: 30,
            includedPrints: [{ id: 'print_kv_1', productId: 'PP07', name: 'Ảnh phóng 40x60 8K siêu trong Bọc cạnh bạc', quantity: 1 }]
        }
    }
];

// The initial data, now combined from separate arrays
export const initialComboPackages: ComboPackage[] = [
    ...cuoiStudioPackages,
    ...babyPackages,
    ...giaDinhPackages,
    ...sinhNhatPackages,
    ...bauPackages,
    ...conceptPackages,
    ...kyYeuPackages
];

/**
 * Sorts packages first by name (alphabetically), then by ID (natural sort for numbers).
 * @param packagesToSort The array of packages to sort.
 * @returns A new array with the sorted packages.
 */
export const sortPackages = (packagesToSort: ComboPackage[]): ComboPackage[] => {
    return [...packagesToSort].sort((a, b) => {
        const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
        // Primary sort: by name
        const nameComparison = a.name.localeCompare(b.name, 'vi', { sensitivity: 'base' });
        if (nameComparison !== 0) {
            return nameComparison;
        }
        // Secondary sort: by ID using natural sort
        return collator.compare(a.id, b.id);
    });
};

/**
 * Loads packages from localStorage. If no data is found, returns the initial default data.
 * @returns An array of ComboPackage.
 */
export const loadPackages = (): ComboPackage[] => {
    try {
        const savedPackages = localStorage.getItem(PACKAGES_STORAGE_KEY);
        if (savedPackages) {
            return sortPackages(JSON.parse(savedPackages));
        }
    } catch (error) {
        console.error("Could not load packages from localStorage", error);
    }
    // If nothing is saved or there's an error, return the initial set
    return sortPackages(initialComboPackages);
};

/**
 * Saves an array of packages to localStorage.
 * @param packages The array of packages to save.
 */
export const savePackages = (packages: ComboPackage[]): void => {
    try {
        localStorage.setItem(PACKAGES_STORAGE_KEY, JSON.stringify(packages));
    } catch (error) {
        console.error("Could not save packages to localStorage", error);
    }
};

/**
 * Resets package data to default by clearing the relevant localStorage entry.
 */
export const resetPackages = (): void => {
    try {
        localStorage.removeItem(PACKAGES_STORAGE_KEY);
    } catch (error) {
        console.error("Could not reset packages in localStorage", error);
    }
};

