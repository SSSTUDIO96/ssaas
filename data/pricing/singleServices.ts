
import { SingleService } from '../../types';

export const initialSingleServices: SingleService[] = [
    {
        id: 'M01',
        category: 'Makeup',
        name: 'Trang điểm cô dâu (Lẻ)',
        price: 1200000, // Cập nhật giá thu khách 1tr2
        employeeSalary: 250000, // Lương nhân viên 250k
        freelancerSalary: 350000, // Lương CTV 350k
        location: 'Tại nhà/Tiệc',
        duration: 120, // 90-120 phút
        travelSurcharge: true,
    },
    {
        id: 'M02',
        category: 'Makeup',
        name: 'Trang điểm Mẹ Cô dâu / Chú rể',
        price: 500000, // Giá thu khách 500k
        employeeSalary: 200000, // Lương nhân viên 200k
        freelancerSalary: 250000, // Lương CTV 250k
        location: 'Tại nhà/Tiệc',
        duration: 60, 
        travelSurcharge: false, 
    },
    {
        id: 'M03',
        category: 'Makeup',
        name: 'Makeup Người nhà / Bê lễ',
        price: 300000,
        employeeSalary: 120000,
        freelancerSalary: 150000,
        location: 'Tại nhà/Tiệc',
        duration: 45,
        travelSurcharge: false,
    },
    {
        id: 'M04',
        category: 'Makeup',
        name: 'Makeup Kỷ Yếu',
        price: 300000,
        employeeSalary: 150000,
        location: 'Tại studio',
        duration: 90,
        travelSurcharge: true,
    },
    {
        id: 'M05', // New ID
        category: 'Makeup',
        name: 'Makeup Em bé / Con gái nhỏ',
        price: 200000, // Thu khách
        employeeSalary: 60000, // Lương tham chiếu cho Con gái nhỏ
        location: 'Tại studio',
        duration: 30,
        travelSurcharge: false,
    },
    {
        id: 'P01',
        category: 'Chụp ảnh',
        name: 'Chụp ảnh lẻ 1 giờ',
        price: 1500000,
        employeeSalary: 300000,
    },
    {
        id: 'P02',
        category: 'Chụp ảnh',
        name: 'Chụp Flycam',
        price: 3000000,
        employeeSalary: 700000,
    },
    {
        id: 'P_ENGAGEMENT',
        category: 'Chụp ảnh',
        name: 'Chụp ảnh ngày ăn hỏi (Lẻ)',
        price: 2000000,
        employeeSalary: 800000,
    },
    {
        id: 'P_WEDDING',
        category: 'Chụp ảnh',
        name: 'Chụp ảnh ngày cưới (Lẻ)',
        price: 2500000,
        employeeSalary: 1000000,
    },
    // --- Dịch vụ sửa ảnh lẻ ---
    {
        id: 'P_EDIT_WED',
        category: 'Sửa ảnh',
        name: 'Sửa ảnh lẻ (Cưới/Gia đình/Couple)',
        price: 50000,
        employeeSalary: 10000, 
    },
    {
        id: 'P_EDIT_CONCEPT',
        category: 'Sửa ảnh',
        name: 'Sửa ảnh lẻ (Concept/Bầu/SN/Kỷ yếu)',
        price: 40000,
        employeeSalary: 8000, 
    },
    {
        id: 'P_EDIT_BABY',
        category: 'Sửa ảnh',
        name: 'Sửa ảnh lẻ (Baby)',
        price: 20000,
        employeeSalary: 4000, 
    },
    // --- End Dịch vụ sửa ảnh lẻ ---
    {
        id: 'R01',
        category: 'Thuê đồ',
        name: 'Thuê váy cưới dòng Basic',
        price: 2000000,
        costumeId: 'V001',
    },
    {
        id: 'R02',
        category: 'Thuê đồ',
        name: 'Thuê vest chú rể',
        price: 1000000,
        costumeId: 'S001',
    }
];
