
import React, { useState } from 'react';
import { useSaas, SaaSPackage, Tenant } from '../../contexts/SaasContext';
import { saasUtils } from '../../utils/saasUtils';

const SERVICES_LIST = [
    'Chụp ảnh Baby',
    'Chụp ảnh Gia đình',
    'Chụp ảnh Sinh nhật / Concept',
    'Chụp ảnh Cưới',
    'Makeup',
    'Quay phóng sự'
];

const SaasRegister: React.FC = () => {
    const { addTenant, packages, tenants, maxSlots } = useSaas();

    // Slot Calculation
    const activeTenantsCount = tenants.filter(t => !t.isWaiting && t.status !== 'Expired').length;
    const isFull = activeTenantsCount >= maxSlots;
    const slotsLeft = Math.max(0, maxSlots - activeTenantsCount);

    // Form States
    const [fullName, setFullName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [studioName, setStudioName] = useState('');

    const [selectedServices, setSelectedServices] = useState<string[]>([]);
    const [selectedPackageId, setSelectedPackageId] = useState<string>('');
    const [subdomain, setSubdomain] = useState('');
    const [isPricingModalOpen, setIsPricingModalOpen] = useState(false); // New state for modalfalse);

    const [isSubmitting, setIsSubmitting] = useState(false);

    const [successData, setSuccessData] = useState<{ subdomain: string, package: string, isWait?: boolean, queuePos?: number } | null>(null);

    const handleServiceToggle = (service: string) => {
        if (selectedServices.includes(service)) {
            setSelectedServices(selectedServices.filter(s => s !== service));
        } else {
            setSelectedServices([...selectedServices, service]);
        }
    };

    const generateSubdomainFromName = (name: string) => {
        // Remove Vietnamese diacritics and special chars, convert to lowercase
        const normalized = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'd')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');
        return normalized || `studio-${Math.random().toString(36).substring(2, 7)}`;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!email) {
            alert("Gmail là bắt buộc!");
            return;
        }

        setIsSubmitting(true);

        // Simulation of API delay
        setTimeout(() => {
            const pkg = packages.find(p => p.id === selectedPackageId);
            const isFree = selectedPackageId === 'free';

            // Auto-generate subdomain from studio name
            const subdomain = generateSubdomainFromName(studioName);

            const newTenant: Omit<Tenant, 'id' | 'createdAt'> = {
                subdomain: subdomain,
                name: studioName,
                buyerName: fullName,
                phone: phone,
                email: email,
                address: address,
                services: selectedServices,
                packageTier: pkg ? pkg.id as any : 'Basic',
                features: pkg ? pkg.features : [],
                status: 'Active',
                paymentStatus: isFree ? 'Paid' : 'Unpaid',
                expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days trial
                adminUsername: subdomain, // Default username = subdomain
                adminPassword: '123' // Default for new accounts
            };

            addTenant(newTenant);

            // Calculate wait pos locally for immediate feedback (actual logic is in context)
            const currentQueue = tenants.filter(t => t.isWaiting).length;
            const myQueuePos = isFull ? currentQueue + 1 : undefined;

            setSuccessData({
                subdomain: subdomain,
                package: pkg?.name || 'Gói đăng ký',
                isWait: isFull,
                queuePos: myQueuePos
            });
            setIsSubmitting(false);

        }, 1500);
    };

    if (successData) {
        const url = saasUtils.getTenantUrl(successData.subdomain);
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8 font-sans">
                <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full text-center">
                    {successData.isWait ? (
                        <>
                            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-yellow-100 mb-6">
                                <span className="text-3xl">⏳</span>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Đã vào Danh Sách Chờ!</h2>
                            <p className="text-gray-600 mb-6">
                                Xin lỗi, hiện tại đã hết suất đăng ký. Bạn đang ở vị trí:
                            </p>
                            <div className="text-5xl font-bold text-yellow-600 mb-6">
                                #{successData.queuePos}
                            </div>
                            <p className="text-sm text-gray-500 bg-gray-100 p-3 rounded">
                                Chúng tôi sẽ liên hệ qua SĐT <strong>{phone}</strong> ngay khi có Studio khác hết hạn hoặc hệ thống mở thêm Slot.
                            </p>
                            <div className="mt-6">
                                <a href="/" className="text-indigo-600 hover:text-indigo-500 font-medium">Trở về trang chủ</a>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-6">
                                <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Đăng ký thành công!</h2>
                            <p className="text-gray-600 mb-6">
                                Chào mừng bạn gia nhập hệ thống. Bạn là thành viên thứ <strong>{maxSlots - slotsLeft} / {maxSlots}</strong>.
                            </p>
                            <p className="text-sm text-gray-500 mb-4">
                                Gói cước: <strong>{successData.package}</strong> <br />
                                <span className="text-xs">(Vui lòng thanh toán phí khởi tạo để kích hoạt toàn bộ tính năng)</span>
                            </p>

                            <div className="bg-gray-100 p-4 rounded-lg mb-6 border border-gray-200">
                                <p className="text-sm text-gray-500 uppercase font-medium">Đường dẫn truy cập của bạn</p>
                                <p className="text-xl font-bold text-indigo-600 break-all">{successData.subdomain}.sspro.vn</p>
                            </div>

                            <div className="text-left bg-blue-50 p-4 rounded text-sm text-blue-800 mb-6">
                                <p><strong>Tài khoản mặc định:</strong></p>
                                <ul className="list-disc pl-5 mt-1">
                                    <li>User: {successData.subdomain}</li>
                                    <li>Pass: 123</li>
                                </ul>
                            </div>

                            <a href={url} className="block w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded focus:outline-none focus:shadow-outline transition duration-150 ease-in-out">
                                Truy cập Studio Ngay
                            </a>
                        </>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8 font-sans">
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-10">
                    <h2 className="text-3xl font-extrabold text-gray-900">
                        Đăng ký sử dụng SS PRO
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        Tham gia ngay để trải nghiệm phần mềm quản lý Studio chuyên nghiệp
                    </p>
                </div>

                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">

                    {/* SLOT STATUS ALERT */}
                    <div className={`mb-6 p-4 rounded-md border text-center ${isFull ? 'bg-yellow-50 border-yellow-200 text-yellow-800' : 'bg-green-50 border-green-200 text-green-800'}`}>
                        {isFull ? (
                            <div>
                                <h3 className="text-lg font-bold">⚠️ ĐÃ HẾT SUẤT ĐĂNG KÝ TRỰC TIẾP ({maxSlots}/{maxSlots})</h3>
                                <p className="text-sm mt-1">Hệ thống đang quá tải. Bạn sẽ được đưa vào <strong>Danh sách chờ</strong> và thông báo khi có slot trống.</p>
                            </div>
                        ) : (
                            <div>
                                <h3 className="text-lg font-bold">🔥 ĐANG MỞ CỔNG ĐĂNG KÝ ({activeTenantsCount}/{maxSlots})</h3>
                                <p className="text-sm mt-1">Chỉ còn <strong>{slotsLeft}</strong> suất đăng ký trực tiếp. Hãy nhanh tay!</p>
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* 1. Thông tin cá nhân */}
                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">1. Thông tin liên hệ</h3>
                            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">Họ và tên *</label>
                                    <div className="mt-1">
                                        <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
                                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border" />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Số điện thoại *</label>
                                    <div className="mt-1">
                                        <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)}
                                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border" />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">Gmail (Bắt buộc) *</label>
                                    <div className="mt-1">
                                        <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border"
                                            placeholder="example@gmail.com" />
                                    </div>
                                </div>
                                <div className="sm:col-span-2">
                                    <label htmlFor="address" className="block text-sm font-medium text-gray-700">Địa chỉ</label>
                                    <div className="mt-1">
                                        <input type="text" value={address} onChange={e => setAddress(e.target.value)}
                                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Thông tin Studio */}
                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                            <h3 className="text-lg font-medium text-gray-900 mb-4">2. Thông tin Studio</h3>
                            <div className="space-y-4">
                                <div>
                                    <label htmlFor="studioName" className="block text-sm font-medium text-gray-700">Tên Studio *</label>
                                    <div className="mt-1">
                                        <input type="text" required value={studioName} onChange={e => setStudioName(e.target.value)}
                                            className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm p-2 border" />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Dịch vụ kinh doanh</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {SERVICES_LIST.map(svc => (
                                            <div key={svc} className="flex items-center">
                                                <input
                                                    id={`svc-${svc}`}
                                                    type="checkbox"
                                                    checked={selectedServices.includes(svc)}
                                                    onChange={() => handleServiceToggle(svc)}
                                                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                />
                                                <label htmlFor={`svc-${svc}`} className="ml-2 block text-sm text-gray-900">
                                                    {svc}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Chọn gói */}
                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                            {/* PRICING DETAIL MODAL TRIGGER */}
                            <div className="mb-6">
                                <div className="flex items-center justify-between bg-indigo-50 p-4 rounded-lg border border-indigo-100">
                                    <div>
                                        <h4 className="text-sm font-bold text-indigo-900">Bảng giá & So sánh tính năng</h4>
                                        <p className="text-xs text-indigo-700 mt-1">Xem chi tiết quyền lợi và tính năng của từng gói trước khi đăng ký.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsPricingModalOpen(true)}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm flex items-center"
                                    >
                                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                                        Xem chi tiết
                                    </button>
                                </div>
                            </div>


                            {/* PRICING MODAL */}
                            {isPricingModalOpen && (
                                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setIsPricingModalOpen(false)}>
                                    <div
                                        className="bg-white rounded-2xl w-full max-w-5xl h-[90vh] overflow-hidden flex flex-col shadow-2xl relative animate-fadeIn"
                                        onClick={e => e.stopPropagation()}
                                    >
                                        {/* Modal Header */}
                                        <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                                            <h3 className="text-xl font-bold text-gray-800">Bảng giá Dịch vụ & So sánh Tính năng</h3>
                                            <button onClick={() => setIsPricingModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-200">
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                            </button>
                                        </div>

                                        {/* Modal Content - Scrollable */}
                                        <div className="flex-1 overflow-y-auto p-6 bg-gray-100">
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                                {packages.map(pkg => {
                                                    const configs: Record<string, { bg: string, border: string, titleColor: string, badgeBg: string, badgeText: string, iconColor: string, suggestion: string }> = {
                                                        'free': {
                                                            bg: 'bg-emerald-50', border: 'border-emerald-200', titleColor: 'text-emerald-800',
                                                            badgeBg: 'bg-emerald-100', badgeText: 'text-emerald-800', iconColor: 'text-emerald-600',
                                                            suggestion: 'Dành cho trải nghiệm'
                                                        },
                                                        'basic': {
                                                            bg: 'bg-white', border: 'border-gray-200', titleColor: 'text-gray-800',
                                                            badgeBg: 'bg-gray-100', badgeText: 'text-gray-800', iconColor: 'text-indigo-600',
                                                            suggestion: 'Mô hình Vừa và nhỏ'
                                                        },
                                                        'pro': {
                                                            bg: 'bg-white', border: 'border-blue-200 ring-2 ring-blue-100', titleColor: 'text-blue-800',
                                                            badgeBg: 'bg-blue-100', badgeText: 'text-blue-800', iconColor: 'text-blue-600',
                                                            suggestion: 'Mô hình chuyên nghiệp'
                                                        },
                                                        'vip': {
                                                            bg: 'bg-gradient-to-br from-indigo-50 to-purple-50', border: 'border-purple-200 ring-2 ring-purple-100', titleColor: 'text-purple-800',
                                                            badgeBg: 'bg-purple-100', badgeText: 'text-purple-800', iconColor: 'text-purple-600',
                                                            suggestion: 'Mô hình phát triển doanh nghiệp'
                                                        }
                                                    };
                                                    const config = configs[pkg.id] || configs['basic'];
                                                    return (
                                                        <div key={pkg.id} className={`relative flex flex-col items-center text-center p-4 rounded-xl border ${config.bg} ${config.border} shadow-sm h-full`}>
                                                            {/* Header */}
                                                            <div className="mb-4 w-full min-h-[60px] flex flex-col justify-center">
                                                                <h3 className={`text-lg font-extrabold uppercase tracking-tight mb-1 ${config.titleColor}`}>{pkg.name}</h3>
                                                                <p className={`text-xs font-medium ${config.titleColor} opacity-80 italic`}>{config.suggestion}</p>
                                                            </div>

                                                            {/* Price */}
                                                            <div className="mb-6 w-full flex flex-col items-center">
                                                                <span className={`inline-block ${config.badgeBg} ${config.badgeText} text-[10px] font-bold px-2 py-0.5 rounded-full mb-2`}>
                                                                    Đầu: {pkg.initialPrice.toLocaleString()} đ
                                                                </span>
                                                                <div className="flex justify-center items-baseline text-gray-900">
                                                                    <span className="text-2xl font-extrabold tracking-tight">{pkg.monthlyPrice.toLocaleString()}</span>
                                                                    <span className="text-xs font-semibold text-gray-500 ml-1">đ/tháng</span>
                                                                </div>
                                                            </div>

                                                            {/* Description */}
                                                            <p className="text-gray-600 text-xs mb-6 w-full px-2 min-h-[32px]">{pkg.description}</p>

                                                            {/* Features */}
                                                            <div className="w-full text-center pt-4 border-t border-gray-200/50 flex-1">
                                                                <h4 className="text-[10px] font-bold text-gray-400 uppercase mb-3 text-center tracking-wider">Tính năng nổi bật</h4>
                                                                <ul className="space-y-2 text-xs">
                                                                    {pkg.features.map(f => {
                                                                        const FEATURE_NAMES: Record<string, string> = {
                                                                            'contracts': 'Quản lý Hợp đồng',
                                                                            'personnel': 'Quản lý Nhân sự',
                                                                            'inventory': 'Kho Trang phục',
                                                                            'financial': 'Tài chính & Kế toán',
                                                                            'settings': 'Cài đặt hệ thống',
                                                                            'gallery': 'Phòng Trưng bày',
                                                                            'ai-simulator': 'AI Gợi ý Trang phục',
                                                                            'zalo': 'Tích hợp Zalo OA',
                                                                            'website': 'Website Giới thiệu',
                                                                            'report': 'Báo cáo Thống kê',
                                                                            'production': 'Tiến trình Sản phẩm',
                                                                            'lookup': 'Tra cứu Khách hàng',
                                                                            'tax': 'Hỗ trợ Kê khai thuế',
                                                                            'invoice': 'Xuất Hóa đơn điện tử',
                                                                            'driver_sync': 'Tự động đồng bộ Driver',
                                                                            'client_select': 'Hỗ trợ khách hàng chọn ảnh trực tiếp',
                                                                            'support_chat': 'Tin nhắn hỗ trợ CSKH'
                                                                        };
                                                                        return (
                                                                            <li key={f} className="flex items-center justify-center">
                                                                                <svg className={`w-4 h-4 ${config.iconColor} mr-2 flex-shrink-0`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                                                                <span className="text-gray-700 font-medium whitespace-normal">{FEATURE_NAMES[f] || f}</span>
                                                                            </li>
                                                                        );
                                                                    })}
                                                                </ul>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <h3 className="text-lg font-medium text-gray-900 mb-4">3. Chọn Gói Phần Mềm</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {packages.map(pkg => (
                                    <div
                                        key={pkg.id}
                                        onClick={() => setSelectedPackageId(pkg.id)}
                                        className={`relative border rounded-lg p-4 cursor-pointer flex flex-col justify-between transition-all
                                            ${selectedPackageId === pkg.id
                                                ? 'border-indigo-600 ring-2 ring-indigo-500 bg-indigo-50'
                                                : 'border-gray-300 hover:border-indigo-300 bg-white'}`}
                                    >
                                        <div>
                                            <h4 className="text-base font-bold text-gray-900">{pkg.name}</h4>
                                            <p className="text-xs text-gray-500 mt-1">{pkg.description}</p>
                                        </div>
                                        <div className="mt-4">
                                            {pkg.initialPrice === 0 ? (
                                                <span className="text-lg font-bold text-green-600">Miễn phí hoàn toàn</span>
                                            ) : (
                                                <div className="flex flex-col">
                                                    <div className="text-sm text-gray-600">
                                                        Mua lần đầu: <span className="font-bold text-gray-900">{pkg.initialPrice.toLocaleString()} đ</span>
                                                    </div>
                                                    <div className="text-sm text-indigo-600 font-semibold">
                                                        + {pkg.monthlyPrice.toLocaleString()} đ / tháng
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Submit */}
                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white 
                                    ${isSubmitting ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                            >
                                {isSubmitting ? 'Đang xử lý...' : (isFull ? 'Đăng ký vào Danh Sách Chờ' : 'Xác nhận Đăng Ký')}
                            </button>
                            <p className="mt-4 text-center text-sm text-gray-600">
                                <a href="/" className="font-medium text-indigo-600 hover:text-indigo-500">
                                    Quay lại Đăng nhập
                                </a>
                            </p>
                        </div>

                    </form>
                </div>
            </div >
        </div >
    );
};

export default SaasRegister;
