
import React from 'react';
import { Page, Team, Title, ComboCategory, ItemCategory, OnlineChannel, Salutation, CustomerSource, ConceptStyle } from './types';

// --- ICONS ---
export const HomeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
  </svg>
);

export const DocumentTextIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
  </svg>
);

export const UsersIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-4.663M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Z" />
  </svg>
);

export const PhotoIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
  </svg>
);

export const CurrencyDollarIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
  </svg>
);

export const ChartBarIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
  </svg>
);

export const ArchiveBoxIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" />
  </svg>
);

export const CalendarDaysIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0h18" />
  </svg>
);

export const CheckBadgeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 21 12Z" />
  </svg>
);

export const BanknotesIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.75A.75.75 0 0 1 3 4.5h.75m0 0h.75A.75.75 0 0 1 5.25 6v.75m0 0H3.75m0 0A.75.75 0 0 1 3 7.5v.75m0 0v.75A.75.75 0 0 1 3.75 9h.75m0 0h.75A.75.75 0 0 1 6 8.25v-.75m0 0V6.75A.75.75 0 0 1 5.25 6h-.75m-1.5-1.5A.75.75 0 0 1 3 3.75V3m0 0v.75A.75.75 0 0 1 2.25 3h-.75m0 0h.75A.75.75 0 0 1 3 2.25V3.75m0 0V3m0 0A.75.75 0 0 1 3.75 3h.75m0 0h.75a.75.75 0 0 1 1.75.75v.75m0 0V3.75A.75.75 0 0 1 5.25 3h-.75m-1.5 9.75a.75.75 0 0 1 1.75-.75h.75a.75.75 0 0 1 1.75.75v.75a.75.75 0 0 1-.75.75v-.75zm0 0H3.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 0 1 3.75 15h.75m0 0h.75a.75.75 0 0 1.75.75v.75m0 0V15m0 0A.75.75 0 0 1 5.25 15h-.75M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
  </svg>
);

export const CameraIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.776 48.776 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
  </svg>
);

export const UserGroupIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.941 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" />
  </svg>
);

export const Cog6ToothIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 016 0z" />
  </svg>
);

export const BoltIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z" />
  </svg>
);


export const COMBO_CATEGORIES: ComboCategory[] = ['Cưới Studio', 'Baby', 'Gia đình', 'Sinh Nhật', 'Bầu', 'Concept', 'Couple', 'Kỷ yếu', 'Khác'];
export const ITEM_CATEGORIES: ItemCategory[] = ['Trang phục', 'Phụ kiện', 'Đạo cụ', 'Thiết bị', 'Vật tư', 'Khác'];
export const TEAMS: Team[] = ['Sale', 'Lễ Tân', 'Photo', 'Makeup', 'Hậu kỳ', 'Administrator'];
export const SALUTATIONS: Salutation[] = ['Anh', 'Chị', 'Em', 'Ông', 'Bà', 'Cô', 'Chú', 'Bạn'];
export const CUSTOMER_SOURCES: CustomerSource[] = ['Trực tiếp', 'Khách cũ giới thiệu', 'Facebook', 'Zalo', 'Tiktok', 'Website', 'Khác'];
export const TITLES: Title[] = ['Nhân viên', 'Leader', 'Phó giám đốc', 'Giám Đốc', 'Freelancer', 'Học viên'];
export const TEAM_TRANSLATIONS: Record<string, string> = {
  'Sale': 'Sale',
  'Photo': 'Photo',
  'Makeup': 'Makeup',
  'Administrator': 'Quản trị viên',
  'Lễ Tân': 'Lễ Tân',
  'Hậu kỳ': 'Hậu kỳ'
};
export const COSTUME_GROUPS: Record<string, string[]> = {
  'Váy': ['Váy Cưới', 'Váy Dạ Hội', 'Váy đi bàn', 'Váy Phù dâu'],
  'Vest': ['Vest Nam', 'Vest chú rể', 'Vest bố', 'Vest bé trai'],
  'Áo dài': ['Áo dài cô dâu', 'Áo dài chú rể', 'Áo dài cặp CD CR', 'Áo dài mẹ', 'Áo dài cặp bê lễ', 'Áo dài bê lễ Nam', 'Áo dài bê lễ nữ', 'Áo dài cách tân'],
  'Khác': ['Sườn xám', 'Cổ trang', 'Việt phục', 'Đồ nghề', 'Khác']
};
export const ACCESSORY_ITEMS = ['Vương Miện', 'Voan', 'Lúp', 'Cài tóc', 'Giầy cao gót', 'Giầy da', 'Cà vạt/Nơ', 'Trang sức', 'Hoa cầm tay', 'Quạt', 'Dù', 'Khác'];
export const ONLINE_CHANNELS: OnlineChannel[] = ['Facebook', 'Zalo', 'Tiktok', 'Shopee', 'Taobao'];
export const COUNTRIES = [
  { code: 'CN', name: 'Trung Quốc' }, { code: 'KR', name: 'Hàn Quốc' }, { code: 'JP', name: 'Nhật Bản' },
  { code: 'US', name: 'Mỹ' }, { code: 'UK', name: 'Anh' }, { code: 'FR', name: 'Pháp' },
  { code: 'TH', name: 'Thái Lan' }
];
export const CONCEPT_STYLES: ConceptStyle[] = [
  'Hàn Quốc', 'Châu Âu', 'Vintage', 'Tối giản', 'Cổ trang',
  'Nàng thơ', 'Sexy', 'Cá tính', 'Trong trẻo', 'Phông trơn', 'Khác'
];
export const VIETNAM_BANKS = [
  { value: 'VCB', label: 'Vietcombank (VCB)' },
  { value: 'TCB', label: 'Techcombank (TCB)' },
  { value: 'MB', label: 'MB Bank (MB)' },
  { value: 'ACB', label: 'ACB (Á Châu)' },
  { value: 'VPB', label: 'VPBank (VPB)' },
  { value: 'BIDV', label: 'BIDV (BIDV)' },
  { value: 'ICB', label: 'VietinBank (ICB)' },
  { value: 'VIB', label: 'VIB (VIB)' },
  { value: 'TPB', label: 'TPBank (TPB)' },
  { value: 'STB', label: 'Sacombank (STB)' },
];

export interface MenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  children?: MenuItem[];
  count?: number;
}

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'tong-quan',
    label: 'Tổng Quan',
    icon: <HomeIcon className="h-5 w-5" />,
  },
  {
    id: 'nhan-su',
    label: 'Nhân Sự',
    icon: <UsersIcon className="h-5 w-5" />,
    children: [
      { id: 'nhan-su-so-do-to-chuc', label: 'Sơ đồ tổ chức' },
      { id: 'nhan-su-thong-tin-nhan-vien', label: 'Thông tin nhân viên' },
      { id: 'nhan-su-them-moi', label: 'Thêm mới nhân viên' },
      { id: 'nhan-su-cau-truc-luong', label: 'Cấu trúc lương & Thưởng' },
      { id: 'nhan-su-luong-san-pham', label: 'Lương Sản phẩm' },
      { id: 'nhan-su-thuong-phat', label: 'Thưởng & Phạt' },
      { id: 'nhan-su-bang-luong-tong-hop', label: 'Bảng lương tổng hợp' },
      { id: 'nhan-su-luong-ca-nhan', label: 'Lương của tôi' },
      { id: 'nhan-su-chinh-sach-quy-dinh', label: 'Chính sách & Quy định' },
    ],
  },
  {
    id: 'khach-hang',
    label: 'Khách Hàng (CRM)',
    icon: <UserGroupIcon className="h-5 w-5" />,
  },
  {
    id: 'hop-dong',
    label: 'Hợp Đồng',
    icon: <DocumentTextIcon className="h-5 w-5" />,
    children: [
      { id: 'hop-dong-tao-moi', label: 'Tạo mới hợp đồng' },
      { id: 'hop-dong-danh-sach', label: 'Danh sách hợp đồng' }
    ],
  },
  {
    id: 'lich-lam-viec',
    label: 'Lịch Làm Việc',
    icon: <CalendarDaysIcon className="h-5 w-5" />,
    children: [
      { id: 'lich-lam-viec-xem-lich', label: 'Xem lịch' },
      { id: 'lich-lam-viec-xin-nghi-phep', label: 'Xin nghỉ / OT / Vi phạm' },
      { id: 'lich-lam-viec-bao-cao-tre', label: 'Báo cáo Trễ hạn (KPI)' },
    ],
  },
  {
    id: 'chup-concept-mau',
    label: 'Chụp Mẫu & Concept',
    icon: <CameraIcon className="h-5 w-5" />,
  },
  {
    id: 'phong-trung-bay',
    label: 'Phòng Trưng Bày',
    icon: <PhotoIcon className="h-5 w-5" />,
    children: [
      { id: 'phong-trung-bay-san-pham-anh', label: 'Sản phẩm Ảnh' },
      { id: 'phong-trung-bay-trang-phuc', label: 'Trang phục & Phụ kiện' },
      { id: 'phong-trung-bay-concept', label: 'Concept Chụp' },
      { id: 'phong-trung-bay-am-nhac', label: 'Âm nhạc' }
    ],
  },
  {
    id: 'bang-gia-dich-vu',
    label: 'Bảng Giá Dịch Vụ',
    icon: <CurrencyDollarIcon className="h-5 w-5" />,
    children: [
      { id: 'bang-gia-san-pham-anh', label: 'Sản phẩm Ảnh' },
      { id: 'bang-gia-dich-vu-le', label: 'Dịch vụ lẻ' },
      { id: 'bang-gia-goi-combo', label: 'Gói Combo' },
      { id: 'bang-gia-phu-phi', label: 'Cấu hình Phụ phí' },
    ],
  },
  {
    id: 'tai-chinh-ke-toan',
    label: 'Tài Chính & Kế Toán',
    icon: <BanknotesIcon className="h-5 w-5" />,
    children: [
      { id: 'tai-chinh-tong-quan', label: 'Tổng quan Tài chính' },
      { id: 'tai-chinh-dong-tien', label: 'Quản lý Dòng tiền (Cash Flow)' },
      { id: 'tai-chinh-thanh-toan', label: 'Các khoản phải trả (AP)' },
      { id: 'tai-chinh-loi-nhuan-hop-dong', label: 'Lợi nhuận theo HĐ' },
      { id: 'tai-chinh-phat-sinh', label: 'Chi phí phát sinh' },
      { id: 'tai-chinh-dau-tu', label: 'Tài sản & Đầu tư' },
      { id: 'tai-chinh-boi-thuong', label: 'Bồi thường & Phạt' },
      { id: 'tai-chinh-rut-tien', label: 'Rút tiền / Phân chia' },
      { id: 'tai-chinh-thue', label: 'Kê khai Thuế' },
    ],
  },
  {
    id: 'bao-cao-thong-ke',
    label: 'Báo Cáo Thống Kê',
    icon: <ChartBarIcon className="h-5 w-5" />,
  },
  {
    id: 'kho-trang-phuc',
    label: 'Kho Trang Phục',
    icon: <ArchiveBoxIcon className="h-5 w-5" />,
    children: [
      { id: 'kho-trang-phuc-quan-ly', label: 'Quản lý Kho' },
      { id: 'kho-trang-phuc-nha-cung-cap', label: 'Nhà cung cấp' },
      { id: 'kho-trang-phuc-dat-mua', label: 'Đặt mua (PO)' },
      { id: 'kho-trang-phuc-cho-xu-ly', label: 'Kho Xử lý (Sửa/Giặt)' },
      { id: 'kho-trang-phuc-lich-su-su-dung', label: 'Lịch sử sử dụng' },
    ],
  },
  {
    id: 'phe-duyet',
    label: 'Phê Duyệt',
    icon: <CheckBadgeIcon className="h-5 w-5" />,
    children: [
      { id: 'phe-duyet-nghi-phep', label: 'Duyệt Nghỉ phép / Vi phạm' },
      { id: 'phe-duyet-ot', label: 'Duyệt OT (Làm thêm)' },
      { id: 'phe-duyet-dat-hang', label: 'Duyệt Đặt hàng' },
      { id: 'phe-duyet-mat-khau', label: 'Cấp lại Mật khẩu' },
    ],
  },
  {
    id: 'cai-dat',
    label: 'Cài Đặt',
    icon: <Cog6ToothIcon className="h-5 w-5" />,
    children: [
      { id: 'cai-dat-thong-tin-studio', label: 'Thông tin Studio' },
      { id: 'cai-dat-tai-khoan', label: 'Tài khoản' },
      { id: 'cai-dat-giao-dien', label: 'Giao diện' },
      { id: 'cai-dat-giao-dien-khach', label: 'Giao diện Khách' },
      { id: 'cai-dat-zalo-automation', label: 'Cấu hình Tự động Zalo' },
      { id: 'cai-dat-api', label: 'Cấu hình API' },
    ],
  },
];
