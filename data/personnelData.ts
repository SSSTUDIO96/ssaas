
import { Staff } from '../types';

export const initialStaff: Staff[] = [
  // Giám Đốc: base 10m, allowance 0
  {
    id: 999,
    name: 'QTV', // Changed from Administrator
    title: 'Administrator', // Changed from Giám Đốc
    team: 'System', // Changed from Administrator to look cleaner or keep Administrator
    avatarUrl: 'https://ui-avatars.com/api/?name=ADM&length=3&background=0D8ABC&color=fff', // ADM Avatar
    phone: '0900000000',
    email: 'admin@sspro.vn',
    dob: '1990-01-01',
    startDate: '2018-01-01',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    account: { username: 'ADM', password: 'abc13579', isActive: true }, // ADMIN ACCOUNT - Default Password Updated
    bankAccount: { bankName: 'Vietcombank', accountNumber: '0011001234567', accountHolder: 'ADMINISTRATOR' }
  },
  {
    id: 1,
    name: 'Nguyễn Trọng Chiến',
    title: 'Giám Đốc',
    team: 'Photo',
    avatarUrl: 'https://i.pravatar.cc/150?u=ntchien',
    phone: '0912345001',
    email: 'chien.nguyen@sspro.vn',
    dob: '1988-01-01',
    startDate: '2018-01-01',
    identityCard: '012345678901',
    address: 'Thái Nguyên',
    relativePhone: '0909000111',
    salary: { base: 5000000, allowance: 0 },
    allowanceHistory: [],
    account: { username: 'chien', password: '123', isActive: true }, // Full permission
    bankAccount: { bankName: 'Techcombank', accountNumber: '19031234567890', accountHolder: 'NGUYEN TRONG CHIEN' }
  },

  // Lễ Tân: base 3.5m
  {
    id: 2,
    name: 'Phạm Bảo Nghi',
    title: 'Nhân viên',
    team: 'Lễ Tân',
    avatarUrl: 'https://i.pravatar.cc/150?u=pbnghi',
    phone: '0912345002',
    email: 'nghi.pham@sspro.vn',
    dob: '1995-05-10',
    startDate: '2021-03-15',
    salary: { base: 3500000, allowance: 0 },
    allowanceHistory: [],
    account: { username: 'letan', password: '123', isActive: true } // Reception permissions
  },

  // Sale (Phó giám đốc): base 4m + 2m allowance
  {
    id: 3,
    name: 'Đặng Ngọc Thủy',
    title: 'Phó giám đốc',
    team: 'Sale',
    avatarUrl: 'https://i.pravatar.cc/150?u=dnthuy',
    phone: '0912345003',
    email: 'thuy.dang@sspro.vn',
    dob: '1996-08-20',
    startDate: '2022-02-20',
    identityCard: '098765432109',
    address: 'Hà Nội',
    salary: { base: 4000000, allowance: 2000000 },
    allowanceHistory: [],
    account: { username: 'thuy', password: '123', isActive: true }, // Vice Director permissions
    bankAccount: { bankName: 'MB Bank', accountNumber: '0912345003', accountHolder: 'DANG NGOC THUY' }
  },

  // Sale: Ngọc Anh
  {
    id: 6,
    name: 'Ngọc Anh',
    title: 'Nhân viên',
    team: 'Sale',
    avatarUrl: 'https://ui-avatars.com/api/?name=Ngoc+Anh&background=ffb6c1&color=fff',
    phone: '0912345006',
    email: 'ngoc.anh@sspro.vn',
    dob: '2000-01-01',
    startDate: '2023-12-01',
    salary: { base: 4000000, allowance: 0 },
    allowanceHistory: [],
    account: { username: 'sale', password: '123', isActive: true } // Sale permissions
  },

  // Photo: base 3m (UPDATED)
  {
    id: 4,
    name: 'Nguyễn Văn Biên',
    title: 'Nhân viên',
    team: 'Photo',
    avatarUrl: 'https://i.pravatar.cc/150?u=nvbien',
    phone: '0912345004',
    email: 'bien.nguyen@sspro.vn',
    dob: '1992-11-25',
    startDate: '2020-07-01',
    salary: { base: 3000000, allowance: 0 }, // UPDATED TO 3M
    allowanceHistory: [],
    account: { username: 'photo', password: '123', isActive: true } // Photo permissions
  },

  // Makeup 1: base 4m
  {
    id: 5,
    name: 'Sam Nguyễn',
    title: 'Nhân viên',
    team: 'Makeup',
    avatarUrl: 'https://i.pravatar.cc/150?u=samnguyen',
    phone: '0912345005',
    email: 'sam.nguyen@sspro.vn',
    dob: '1998-03-12',
    startDate: '2023-01-10',
    salary: { base: 4000000, allowance: 0 },
    allowanceHistory: [],
    account: { username: 'makeup', password: '123', isActive: true } // Makeup permissions
  },

  // Makeup 2 (NEW): Freelancer (UPDATED)
  {
    id: 7,
    name: 'Linh Trang',
    title: 'Freelancer', // CHANGED TO FREELANCER
    team: 'Makeup',
    avatarUrl: 'https://ui-avatars.com/api/?name=Linh+Trang&background=f06292&color=fff',
    phone: '0912345007',
    email: 'linh.trang@sspro.vn',
    dob: '1999-05-22',
    startDate: '2024-02-01',
    salary: { base: 0, allowance: 0 }, // SALARY 0
    allowanceHistory: [],
    account: { username: 'makeup2', password: '123', isActive: true } // Makeup permissions
  },

  // --- FREELANCERS (MAKEUP) ---
  {
    id: 1003,
    name: 'Niêm Niêm',
    title: 'Freelancer',
    team: 'Makeup',
    avatarUrl: 'https://ui-avatars.com/api/?name=Niem+Niem&background=ffc0cb&color=fff',
    phone: '098xxxxxx1',
    email: 'niemniem@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_makeup1', password: '123', isActive: true }
  },
  {
    id: 1004,
    name: 'Sam',
    title: 'Freelancer',
    team: 'Makeup',
    avatarUrl: 'https://ui-avatars.com/api/?name=Sam&background=ffc0cb&color=fff',
    phone: '098xxxxxx2',
    email: 'sam.freelance@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_makeup2', password: '123', isActive: true }
  },
  {
    id: 1005,
    name: 'Tạ Thị Duyên',
    title: 'Freelancer',
    team: 'Makeup',
    avatarUrl: 'https://ui-avatars.com/api/?name=Ta+Thi+Duyen&background=ffc0cb&color=fff',
    phone: '098xxxxxx3',
    email: 'duyen.ta@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_makeup3', password: '123', isActive: true }
  },
  {
    id: 1006,
    name: 'Huyền Anna',
    title: 'Freelancer',
    team: 'Makeup',
    avatarUrl: 'https://ui-avatars.com/api/?name=Huyen+Anna&background=ffc0cb&color=fff',
    phone: '098xxxxxx4',
    email: 'huyen.anna@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_makeup4', password: '123', isActive: true }
  },
  {
    id: 1007,
    name: 'Nguyễn Thị Hoa',
    title: 'Freelancer',
    team: 'Makeup',
    avatarUrl: 'https://ui-avatars.com/api/?name=Nguyen+Thi+Hoa&background=ffc0cb&color=fff',
    phone: '098xxxxxx5',
    email: 'hoa.nguyen@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_makeup5', password: '123', isActive: true }
  },

  // --- FREELANCERS (PHOTO) ---
  {
    id: 1008,
    name: 'Ngô Đình Tân',
    title: 'Freelancer',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Ngo+Dinh+Tan&background=87ceeb&color=fff',
    phone: '099xxxxxx1',
    email: 'tan.ngo@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_photo1', password: '123', isActive: true }
  },
  {
    id: 1009,
    name: 'Vũ Xuân Trường',
    title: 'Freelancer',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Vu+Xuan+Truong&background=87ceeb&color=fff',
    phone: '099xxxxxx2',
    email: 'truong.vu@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'freelance_photo2', password: '123', isActive: true }
  },

  // --- HỌC VIÊN (APPRENTICE) ---
  {
    id: 2001,
    name: 'Lê Văn Học',
    title: 'Học viên',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Le+Van+Hoc&background=e0f2f1&color=00695c',
    phone: '095xxxxxx1',
    email: 'hoc.le@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'apprentice_photo', password: '123', isActive: true }
  },
  {
    id: 2002,
    name: 'Trần Văn Pháp',
    title: 'Học viên',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Tran+Van+Phap&background=e0f2f1&color=00695c',
    phone: '095xxxxxx2',
    email: 'phap.tran@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'hocvien_phap', password: '123', isActive: true }
  },
  {
    id: 2003,
    name: 'Nguyễn Đức Huy',
    title: 'Học viên',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Nguyen+Duc+Huy&background=e0f2f1&color=00695c',
    phone: '095xxxxxx3',
    email: 'huy.nguyen@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'hocvien_huy', password: '123', isActive: true }
  },
  {
    id: 2004,
    name: 'Dương Văn Thìn',
    title: 'Học viên',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Duong+Van+Thin&background=e0f2f1&color=00695c',
    phone: '095xxxxxx4',
    email: 'thin.duong@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'hocvien_thin', password: '123', isActive: true }
  },
  {
    id: 2005,
    name: 'Nguyễn Minh Hòa',
    title: 'Học viên',
    team: 'Photo',
    avatarUrl: 'https://ui-avatars.com/api/?name=Nguyen+Minh+Hoa&background=e0f2f1&color=00695c',
    phone: '095xxxxxx5',
    email: 'hoa.nguyen@sspro.vn',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    startDate: '2024-01-01',
    account: { username: 'hocvien_hoa', password: '123', isActive: true }
  },

  // --- Guest/Customer Account for Demo ---
  {
    id: 998,
    name: 'Khách tham quan',
    title: 'Khách hàng',
    team: 'Khách hàng',
    avatarUrl: 'https://ui-avatars.com/api/?name=Guest&background=random',
    phone: '',
    email: '',
    dob: '',
    startDate: '',
    salary: { base: 0, allowance: 0 },
    allowanceHistory: [],
    account: { username: 'guest', password: '123', isActive: true } // Guest permissions
  },
];
