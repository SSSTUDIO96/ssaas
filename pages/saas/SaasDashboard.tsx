import React, { useState } from 'react';
import { Tenant, useSaas, SaaSPackage } from '../../contexts/SaasContext';
import { saasUtils } from '../../utils/saasUtils';
import html2canvas from 'html2canvas';

const calculateDaysUsed = (createdAt: string) => {
    const start = new Date(createdAt);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const isExpired = (expiry: string) => new Date(expiry) < new Date();

const getNextRenewalDate = (createdAt: string) => {
    const start = new Date(createdAt);
    const now = new Date();
    let renewal = new Date(start);

    // Increment month until it's in the future
    while (renewal <= now) {
        renewal.setMonth(renewal.getMonth() + 1);
    }
    return renewal.toLocaleDateString('vi-VN');
};

const SaasDashboard: React.FC = () => {
    const {
        tenants, updateTenant, addTenant, deleteTenant, logout, changeSuperAdminPassword,
        packages, updatePackages, maxSlots, updateMaxSlots,
        passwordRequests, resolvePasswordRequest
    } = useSaas();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPassModalOpen, setIsPassModalOpen] = useState(false); // Admin Password Change
    const togglePassModal = () => setIsPassModalOpen(!isPassModalOpen);


    const handleDownloadImage = async (targetId: string) => {
        if (targetId === 'all') {
            const original = document.getElementById('pricing-grid-all');
            if (original) {
                // Clone for modifying styles without affecting UI
                const clone = original.cloneNode(true) as HTMLElement;

                // STRICTLY FORCE HORIZONTAL LAYOUT via Inline Styles
                // Tailwind classes might fail if html2canvas detects a small viewport, so we use inline styles.
                clone.style.width = '1800px';
                clone.style.minWidth = '1800px';
                clone.style.display = 'grid';
                clone.style.gridTemplateColumns = 'repeat(4, 1fr)'; // Explicitly force 4 columns
                clone.style.gap = '24px';
                clone.style.padding = '32px';
                clone.style.backgroundColor = '#ffffff';
                clone.style.borderRadius = '12px';

                // Positioning off-screen
                clone.style.position = 'fixed';
                clone.style.top = '0';
                clone.style.left = '-9999px';
                clone.style.zIndex = '-9999';

                // Hide action buttons in the clone
                const actions = clone.querySelectorAll('.pricing-actions');
                actions.forEach((el) => (el as HTMLElement).style.display = 'none');

                document.body.appendChild(clone);

                try {
                    const canvas = await html2canvas(clone, {
                        scale: 2,
                        useCORS: true,
                        backgroundColor: '#ffffff',
                        windowWidth: 1920, // Simulate Desktop
                        width: 1800        // Match clone width
                    });
                    const link = document.createElement('a');
                    link.download = `SSPro-BangGia-SoSanh.png`;
                    link.href = canvas.toDataURL('image/png');
                    link.click();
                } catch (error) {
                    console.error("Error generating image:", error);
                    alert("Lỗi khi tải ảnh. Vui lòng thử lại.");
                } finally {
                    document.body.removeChild(clone);
                }
            }
        } else {
            const element = document.getElementById(`pricing-card-${targetId}`);
            if (element) {
                try {
                    const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: null });
                    const link = document.createElement('a');
                    link.download = `SSPro-Pricing-${targetId}.png`;
                    link.href = canvas.toDataURL('image/png');
                    link.click();
                } catch (error) {
                    console.error("Error generating image:", error);
                    alert("Lỗi khi tải ảnh. Vui lòng thử lại.");
                }
            }
        }
    };
    const [activeTab, setActiveTab] = useState<'tenants' | 'waitlist' | 'pricing' | 'requests'>('tenants');
    const [visibleCreds, setVisibleCreds] = useState<Record<string, boolean>>({});

    const toggleCreds = (id: string) => {
        setVisibleCreds(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Metrics Calculation
    const metrics = React.useMemo(() => {
        let totalRevenue = 0;
        let revenueByTier = { Basic: 0, Pro: 0, VIP: 0 };
        let activeTenants = 0;
        let expiringSoon = 0;

        tenants.forEach(t => {
            if (t.isWaiting) return;
            if (t.status === 'Active') activeTenants++;
            // Revenue Logic: Initial Fee + Monthly Fee * Months Used (Simplified for demo to just Initial)
            // In real app, calculate from `revenueData.paidHistory`
            const initial = t.revenueData?.initialFee || 0;
            // Mock monthly calculation:
            const monthsUsed = calculateDaysUsed(t.createdAt) / 30; // Rough
            const monthly = (t.revenueData?.monthlyFee || 0) * Math.floor(monthsUsed);

            const totalForTenant = initial + monthly;
            totalRevenue += totalForTenant;

            if (t.packageTier === 'Basic') revenueByTier.Basic += totalForTenant;
            if (t.packageTier === 'Pro') revenueByTier.Pro += totalForTenant;
            if (t.packageTier === 'VIP') revenueByTier.VIP += totalForTenant;

            if (!isExpired(t.expiryDate)) {
                const daysLeft = Math.ceil((new Date(t.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                if (daysLeft <= 30) expiringSoon++;
            }
        });

        return { totalRevenue, revenueByTier, activeTenants, expiringSoon };
    }, [tenants]);

    // Add Tenant Form State
    const [newTenant, setNewTenant] = useState({
        name: '',
        subdomain: '',
        phone: '',
        email: '',
        buyerName: '',
        packageTier: 'Basic' as 'Basic' | 'Pro' | 'VIP',
        adminPassword: '123'
    });

    // Pricing State
    const [editingPkg, setEditingPkg] = useState<string | null>(null);
    const [selectedTenantForDetail, setSelectedTenantForDetail] = useState<Tenant | null>(null);



    // Handlers
    const toggleStatus = (tenant: Tenant) => {
        const newStatus = tenant.status === 'Active' ? 'Locked' : 'Active';
        if (confirm(`Bạn có chắc muốn ${newStatus === 'Locked' ? 'KHÓA' : 'MỞ KHÓA'} truy cập của ${tenant.name}?`)) {
            updateTenant({ ...tenant, status: newStatus });
        }
    };

    const togglePayment = (tenant: Tenant) => {
        const newStatus = tenant.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid';
        if (confirm(`Xác nhận đổi trạng thái thanh toán thành ${newStatus === 'Paid' ? 'ĐÃ THAN TOÁN' : 'CHƯA THANH TOÁN'} cho ${tenant.name}?`)) {
            updateTenant({ ...tenant, paymentStatus: newStatus });
        }
    };

    const handleResetPassword = (tenant: Tenant) => {
        const newPass = prompt("Nhập mật khẩu mới cho quản trị viên của Studio này:", "123456");
        if (newPass) {
            updateTenant({ ...tenant, adminPassword: newPass });
            alert(`Đã đổi mật khẩu cho ${tenant.subdomain} thành: ${newPass}`);
        }
    };

    const handleAccess = (subdomain: string) => {
        const url = saasUtils.getTenantUrl(subdomain);
        const tenant = tenants.find(t => t.subdomain === subdomain);
        const statusParam = tenant ? `&syncStatus=${tenant.status}` : '';
        // Add bypass token for Super Admin
        window.open(`${url}?accessToken=SUPER_ADMIN_BYPASS${statusParam}`, '_blank');
    };

    const handleAddTenant = (e: React.FormEvent) => {
        e.preventDefault();
        // Validation
        if (!newTenant.name || !newTenant.subdomain || !newTenant.email) {
            alert("Vui lòng nhập đầy đủ thông tin bắt buộc!");
            return;
        }

        // Check subdomain
        if (tenants.some(t => t.subdomain === newTenant.subdomain)) {
            alert("Tên miền phụ này đã tồn tại! Vui lòng chọn tên khác.");
            return;
        }

        addTenant({
            ...newTenant,
            features: packages.find(p => p.id.toLowerCase().includes(newTenant.packageTier.toLowerCase()))?.features || [],
            expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year default
            status: 'Active',
            paymentStatus: 'Unpaid',
            adminUsername: 'admin',
            services: []
        });

        setIsModalOpen(false);
        setNewTenant({
            name: '',
            subdomain: '',
            phone: '',
            email: '',
            buyerName: '',
            packageTier: 'Basic',
            adminPassword: '123'
        });
        alert("Đã thêm Studio thành công!");
    };

    const handleChangeAdminPass = () => {
        const newPass = prompt("Nhập mật khẩu Super Admin mới:");
        if (newPass) {
            changeSuperAdminPassword(newPass);
            alert("Đã đổi mật khẩu Super Admin thành công! Vui lòng ghi nhớ.");
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
            {/* Topbar */}
            <div className="bg-indigo-700 text-white px-6 py-4 flex justify-between items-center shadow-lg">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">SS PRO ADMIN</h1>
                    <p className="text-indigo-200 text-sm">Trung tâm quản lý hệ thống SaaS</p>
                </div>
                <div className="flex items-center space-x-4">
                    <span>Xin chào, <strong>Super Admin</strong></span>
                    <button
                        onClick={handleChangeAdminPass}
                        className="text-indigo-200 hover:text-white text-sm underline"
                    >
                        Đổi mật khẩu
                    </button>
                    <button
                        onClick={logout}
                        className="bg-indigo-800 hover:bg-indigo-900 px-3 py-1 rounded border border-indigo-600 text-sm transition-colors"
                    >
                        Đăng xuất
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="w-full px-4 sm:px-6 lg:px-8 py-8">

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <div className="text-gray-500 text-sm font-medium uppercase">Tổng Studio</div>
                        <div className="text-3xl font-bold text-gray-900 mt-2">{tenants.length}</div>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <div className="text-gray-500 text-sm font-medium uppercase">Đang hoạt động</div>
                        <div className="text-3xl font-bold text-green-600 mt-2">{tenants.filter(t => t.status === 'Active' && !isExpired(t.expiryDate)).length}</div>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <div className="text-gray-500 text-sm font-medium uppercase">Sắp hết hạn (30 ngày)</div>
                        <div className="text-3xl font-bold text-yellow-600 mt-2">0</div>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <div className="text-gray-500 text-sm font-medium uppercase">Tổng Doanh Thu</div>
                        <div className="text-3xl font-bold text-blue-600 mt-2">{metrics.totalRevenue.toLocaleString()} đ</div>
                        <div className="text-xs text-gray-400 mt-1 space-x-2">
                            <span>Basic: {(metrics.revenueByTier.Basic / 1000000).toFixed(1)}M</span>
                            <span>| Pro: {(metrics.revenueByTier.Pro / 1000000).toFixed(1)}M</span>
                            <span>| VIP: {(metrics.revenueByTier.VIP / 1000000).toFixed(1)}M</span>
                        </div>
                    </div>
                </div>

                {/* TABS */}
                <div className="border-b border-gray-200 mb-6">
                    <nav className="-mb-px flex space-x-8">
                        <button
                            onClick={() => setActiveTab('tenants')}
                            className={`${activeTab === 'tenants' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                        >
                            Danh sách Chi nhánh
                        </button>
                        <button
                            onClick={() => setActiveTab('waitlist')}
                            className={`${activeTab === 'waitlist' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                        >
                            Danh Sách Chờ
                            {tenants.filter(t => t.isWaiting).length > 0 && (
                                <span className="ml-2 bg-yellow-100 text-yellow-800 py-0.5 px-2 rounded-full text-xs">
                                    {tenants.filter(t => t.isWaiting).length}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => setActiveTab('pricing')}
                            className={`${activeTab === 'pricing' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                        >
                            Cấu hình Bảng giá
                        </button>
                        <button
                            onClick={() => setActiveTab('requests')}
                            className={`${activeTab === 'requests' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                        >
                            Yêu cầu Mật khẩu
                            {passwordRequests.filter(r => r.status === 'Pending').length > 0 && (
                                <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs">
                                    {passwordRequests.filter(r => r.status === 'Pending').length}
                                </span>
                            )}
                        </button>
                    </nav>
                </div>

                {/* CONTENT */}
                {activeTab === 'tenants' && (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden w-full"> {/* Removed overflow-hidden from container to handle table scroll better if needed, but keeping for rounded corners. Added w-full */}


                        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                            <h2 className="text-lg font-bold text-gray-800">Danh sách Chi nhánh (Tenants)</h2>
                            <button
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md font-medium text-sm shadow-sm transition-colors"
                                onClick={() => setIsModalOpen(true)}
                            >
                                + Thêm Studio Mới
                            </button>
                        </div>

                        {/* STATUS BAR */}
                        <div className="bg-blue-50 border border-blue-200 rounded px-4 py-3 mb-6 flex justify-between items-center text-sm text-blue-800">
                            <div className="flex items-center gap-2">
                                <span>Slot hiện tại: <strong>{tenants.filter(t => !t.isWaiting && t.status !== 'Expired').length} / {maxSlots}</strong></span>
                                <button
                                    onClick={() => {
                                        const newMax = prompt("Nhập số lượng Slot tối đa mới:", maxSlots.toString());
                                        if (newMax && !isNaN(Number(newMax))) {
                                            updateMaxSlots(Number(newMax));
                                        }
                                    }}
                                    className="bg-white border border-blue-300 rounded px-2 py-0.5 text-xs font-semibold hover:bg-blue-100 transition-colors"
                                    title="Mở rộng số lượng Slot"
                                >
                                    + Mở rộng
                                </button>
                            </div>
                            <span>Nếu xóa/hết hạn studio, slot sẽ trống để duyệt DS chờ.</span>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                            <div>
                                <table className="w-full divide-y divide-gray-200"> {/* Increased min-width to force scroll */}
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thông tin Studio</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Liên hệ</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tài khoản QTV</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gói / Dịch vụ</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thời hạn</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {tenants.filter(t => !t.isWaiting).map(tenant => {
                                            const expired = isExpired(tenant.expiryDate);
                                            return (
                                                <tr key={tenant.id} className="hover:bg-gray-50">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center">
                                                            <div>
                                                                <div className="text-sm font-bold text-gray-900">{tenant.name}</div>
                                                                <div className="text-sm text-gray-500">Sub: <span className="font-mono bg-gray-100 px-1 rounded">{tenant.subdomain}</span></div>
                                                                {tenant.customDomain && (
                                                                    <div className="text-sm text-indigo-600 font-semibold">Domain: {tenant.customDomain}</div>
                                                                )}
                                                                <button
                                                                    onClick={() => setSelectedTenantForDetail(tenant)}
                                                                    className="text-xs text-indigo-600 hover:text-indigo-800 underline mt-1"
                                                                >
                                                                    Xem chi tiết
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-xs text-gray-600 space-y-1">
                                                            <div className="font-medium">{tenant.buyerName}</div>
                                                            <div>{tenant.phone}</div>
                                                            <div className="text-indigo-500">{tenant.email}</div>
                                                            {tenant.address && (
                                                                <div className="text-gray-400 italic max-w-[150px] truncate" title={tenant.address}>
                                                                    {tenant.address}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div
                                                            className="text-sm text-gray-900 font-mono bg-indigo-50 px-2 py-1 rounded border border-indigo-100 inline-block min-w-[120px] cursor-pointer hover:bg-indigo-100 transition-colors select-none"
                                                            onClick={() => toggleCreds(tenant.id)}
                                                            title="Click để hiển thị/ẩn thông tin"
                                                        >
                                                            {visibleCreds[tenant.id] ? (
                                                                <div className="flex items-center gap-2">
                                                                    <div>
                                                                        <div>U: <strong>{tenant.subdomain}</strong></div>
                                                                        <div>P: <strong>123</strong></div>
                                                                    </div>
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            navigator.clipboard.writeText(`U: ${tenant.subdomain}\nP: 123`);
                                                                            alert('Đã copy thông tin đăng nhập!');
                                                                        }}
                                                                        className="ml-2 p-1 bg-indigo-200 hover:bg-indigo-300 rounded text-indigo-700 transition-colors"
                                                                        title="Copy thông tin đăng nhập"
                                                                    >
                                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                                                                        </svg>
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <div className="flex flex-col items-center justify-center py-1 text-indigo-400">
                                                                    <span className="text-[10px] font-bold uppercase tracking-wider">Hiển thị</span>
                                                                    <svg className="w-4 h-4 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                                                                </div>
                                                            )}
                                                        </div>
                                                        {visibleCreds[tenant.id] && (
                                                            <div className="text-[10px] text-gray-400 mt-1 italic">
                                                                (Hoặc: {tenant.name.toLowerCase().replace(/\s+/g, '')})
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-1">
                                                            {tenant.features.slice(0, 3).map(f => (
                                                                <span key={f} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                                                    {f}
                                                                </span>
                                                            ))}
                                                            {tenant.features.length > 3 && <span className="text-xs text-gray-400">+{tenant.features.length - 3}</span>}
                                                        </div>
                                                        {tenant.services && tenant.services.length > 0 && (
                                                            <div className="mt-1 text-[10px] text-gray-500">
                                                                DV: {tenant.services.join(', ')}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex flex-col space-y-1">
                                                            <div className={`text-sm font-bold px-2 py-0.5 rounded w-max mb-1 
                                                                ${tenant.packageTier === 'Basic' ? 'bg-sky-100 text-sky-800' :
                                                                    tenant.packageTier === 'Pro' ? 'bg-orange-100 text-orange-800' :
                                                                        tenant.packageTier === 'VIP' ? 'bg-fuchsia-100 text-fuchsia-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                                                {tenant.packageTier}
                                                            </div>
                                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full w-max 
                                                    ${tenant.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                                {tenant.status === 'Active' ? 'Đang hoạt động' : 'Đã khóa'}
                                                            </span>
                                                            <button
                                                                onClick={() => togglePayment(tenant)}
                                                                title="Click để đổi trạng thái thanh toán"
                                                                className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full w-max cursor-pointer hover:opacity-80 transition-opacity
                                                    ${tenant.paymentStatus === 'Paid' ? 'bg-green-50 text-green-600 border border-green-200' : 'bg-yellow-50 text-yellow-600 border border-yellow-200'}`}>
                                                                {tenant.paymentStatus === 'Paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                                            </button>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                        <div className={expired ? "text-red-600 font-bold" : ""}>
                                                            Hết hạn: {new Date(tenant.expiryDate).toLocaleDateString()}
                                                        </div>
                                                        <div className="text-xs text-indigo-600 font-medium">
                                                            Gia hạn: {getNextRenewalDate(tenant.createdAt)} hàng tháng
                                                        </div>
                                                        <div className="text-xs text-gray-400">
                                                            Đã dùng: {calculateDaysUsed(tenant.createdAt)} ngày
                                                        </div>
                                                        <div className="mt-1 text-xs text-blue-600 font-semibold bg-blue-50 p-1 rounded inline-block">
                                                            Revenue: {((tenant.revenueData?.initialFee || 0) + (tenant.revenueData?.monthlyFee || 0)).toLocaleString()} đ
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                                        <button
                                                            onClick={() => handleAccess(tenant.subdomain)}
                                                            className="text-indigo-600 hover:text-indigo-900 border border-indigo-200 px-2 py-1 rounded hover:bg-indigo-50"
                                                        >
                                                            Truy cập
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                const current = tenant.customDomain || '';
                                                                const newDomain = prompt(`Cập nhật tên miền riêng cho ${tenant.name} (nhập trống để xóa):`, current);
                                                                if (newDomain !== null) {
                                                                    updateTenant({ ...tenant, customDomain: newDomain.trim() || undefined });
                                                                }
                                                            }}
                                                            className="text-blue-600 hover:text-blue-900 border border-blue-200 px-2 py-1 rounded hover:bg-blue-50"
                                                            title="Cấu hình tên miền riêng"
                                                        >
                                                            Domain
                                                        </button>
                                                        <button
                                                            onClick={() => toggleStatus(tenant)}
                                                            className={`${tenant.status === 'Active' ? 'text-orange-600 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'} border border-gray-200 px-2 py-1 rounded`}
                                                        >
                                                            {tenant.status === 'Active' ? 'Khóa' : 'Mở'}
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                if (confirm(`Xóa vĩnh viễn Studio "${tenant.name}"?\nHành động này không thể hoàn tác!`)) {
                                                                    deleteTenant(tenant.id);
                                                                }
                                                            }}
                                                            className="text-red-600 hover:text-red-900 hover:bg-red-50 border border-red-200 px-2 py-1 rounded"
                                                            title="Xóa vĩnh viễn"
                                                        >
                                                            Xóa
                                                        </button>
                                                        <button
                                                            onClick={() => handleResetPassword(tenant)}
                                                            className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 px-2 py-1 rounded"
                                                            title="Đặt lại mật khẩu"
                                                        >
                                                            Pass
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
                {/* MODAL: TENANT DETAIL */}
                {selectedTenantForDetail && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-60 flex items-center justify-center">
                        <div className="relative bg-white rounded-lg shadow-xl p-8 max-w-2xl w-full">
                            <button onClick={() => setSelectedTenantForDetail(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                                <span className="text-2xl">&times;</span>
                            </button>
                            <h3 className="text-xl font-bold text-gray-900 mb-6 border-b pb-2">Thông tin chi tiết Studio</h3>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Tên Studio</label>
                                        <p className="text-gray-900 font-medium">{selectedTenantForDetail.name}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Người đại diện</label>
                                        <p className="text-gray-900">{selectedTenantForDetail.buyerName}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Email</label>
                                        <p className="text-gray-900">{selectedTenantForDetail.email}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Số điện thoại</label>
                                        <p className="text-gray-900">{selectedTenantForDetail.phone}</p>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Subdomain (Mặc định)</label>
                                        <p className="text-indigo-600 font-mono">{selectedTenantForDetail.subdomain}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Gói dịch vụ</label>
                                        <p className="text-gray-900 font-bold">{selectedTenantForDetail.packageTier}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Dịch vụ kinh doanh</label>
                                        <p className="text-gray-900">{selectedTenantForDetail.services?.join(', ') || 'Chưa cập nhật'}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Địa chỉ</label>
                                        <p className="text-gray-900">{selectedTenantForDetail.address || 'Chưa cập nhật'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-gray-100">
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Ngày đăng ký</label>
                                        <p className="text-gray-900">{new Date(selectedTenantForDetail.createdAt).toLocaleString('vi-VN')}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-gray-500 uppercase">Ngày hết hạn</label>
                                        <p className={`font-bold ${new Date(selectedTenantForDetail.expiryDate) < new Date() ? 'text-red-600' : 'text-green-600'}`}>
                                            {new Date(selectedTenantForDetail.expiryDate).toLocaleDateString('vi-VN')}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 flex justify-end">
                                <button
                                    onClick={() => setSelectedTenantForDetail(null)}
                                    className="bg-gray-100 text-gray-700 px-4 py-2 rounded hover:bg-gray-200 transition-colors"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'pricing' && (
                    <div>
                        <div className="flex justify-end mb-4">
                            <button
                                onClick={() => handleDownloadImage('all')}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center shadow-md text-sm"
                            >
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                Tải ảnh bảng giá (Tất cả)
                            </button>
                        </div>

                        {/* Pricing Grid */}
                        <div id="pricing-grid-all" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-4 bg-white rounded-xl">
                            {
                                packages.map(pkg => {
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
                                        <div id={`pricing-card-${pkg.id}`} key={pkg.id} className={`relative flex flex-col items-center text-center p-8 rounded-2xl border ${config.bg} ${config.border} shadow-sm hover:shadow-xl transition-all duration-300 h-full`}>
                                            {/* Action Buttons */}
                                            <div className="absolute top-4 right-4 flex space-x-2 pricing-actions">
                                                <button
                                                    onClick={() => handleDownloadImage(pkg.id)}
                                                    className="p-2 rounded-full text-gray-400 hover:text-indigo-600 hover:bg-white/50 transition-colors"
                                                    title="Tải ảnh gói này"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        const newInitial = prompt(`Nhập phí khởi tạo mới cho gói ${pkg.name}:`, pkg.initialPrice.toString());
                                                        const newMonthly = prompt(`Nhập phí duy trì hàng tháng cho gói ${pkg.name}:`, pkg.monthlyPrice.toString());

                                                        if (newInitial !== null && newMonthly !== null && !isNaN(Number(newInitial)) && !isNaN(Number(newMonthly))) {
                                                            const updated = packages.map(p => p.id === pkg.id ? {
                                                                ...p,
                                                                initialPrice: Number(newInitial),
                                                                monthlyPrice: Number(newMonthly)
                                                            } : p);
                                                            updatePackages(updated);
                                                        }
                                                    }}
                                                    className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-white/50 transition-colors"
                                                    title="Chỉnh sửa giá"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path>
                                                    </svg>
                                                </button>
                                            </div>

                                            {/* Header - Fixed Height for alignment */}
                                            <div className="mb-6 w-full min-h-[80px] flex flex-col justify-center">
                                                <h3 className={`text-2xl font-extrabold uppercase tracking-tight mb-2 ${config.titleColor}`}>{pkg.name}</h3>
                                                <p className={`text-sm font-medium ${config.titleColor} opacity-80 italic`}>{config.suggestion}</p>
                                            </div>

                                            {/* Price - Fixed Alignment */}
                                            <div className="mb-8 w-full min-h-[100px] flex flex-col justify-center items-center">
                                                <span className={`inline-block ${config.badgeBg} ${config.badgeText} text-xs font-bold px-3 py-1 rounded-full mb-2`}>
                                                    Đầu: {pkg.initialPrice.toLocaleString()} đ
                                                </span>
                                                <div className="flex justify-center items-baseline text-gray-900">
                                                    <span className="text-3xl font-extrabold tracking-tight">{pkg.monthlyPrice.toLocaleString()}</span>
                                                    <span className="text-sm font-semibold text-gray-500 ml-1">đ/tháng</span>
                                                </div>
                                            </div>

                                            {/* Description */}
                                            <p className="text-gray-600 text-sm mb-8 w-full px-4 min-h-[40px]">{pkg.description}</p>

                                            {/* Features */}
                                            <div className="w-full text-left pt-6 border-t border-gray-200/50 flex-1">
                                                <h4 className="text-xs font-bold text-gray-400 uppercase mb-4 text-center tracking-wider">Tính năng nổi bật</h4>
                                                {pkg.id === 'free' ? (
                                                    <div className={`rounded-xl p-4 text-center bg-white/60 border ${config.border}`}>
                                                        <p className={`${config.iconColor} font-bold mb-1`}>Miễn phí 3 tháng đầu</p>
                                                        <p className="text-xs text-xs opacity-75">(Trải nghiệm full tính năng)</p>
                                                    </div>
                                                ) : (
                                                    <ul className="space-y-3 text-sm">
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
                                                                <li key={f} className="flex items-start">
                                                                    <svg className={`w-5 h-5 ${config.iconColor} mr-3 flex-shrink-0`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                                                    <span className="text-gray-700 font-medium">{FEATURE_NAMES[f] || f}</span>
                                                                </li>
                                                            );
                                                        })}
                                                    </ul>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            }
                        </div >
                    </div>
                )}

                {/* REQUESTS TAB */}
                {
                    activeTab === 'requests' && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                                <h2 className="text-lg font-bold text-gray-800">Yêu cầu khôi phục mật khẩu</h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thời gian</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thông tin yêu cầu</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {passwordRequests.length === 0 && (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-8 text-center text-gray-500">Chưa có yêu cầu nào.</td>
                                            </tr>
                                        )}
                                        {passwordRequests.map(req => (
                                            <tr key={req.id}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(req.requestDate).toLocaleString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900">{req.studioName}</div>
                                                    <div className="text-sm text-gray-500">{req.subdomain}.sspro.vn</div>
                                                    <div className="text-xs text-gray-400">{req.phone} - {req.email}</div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                    ${req.status === 'Resolved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                                        {req.status === 'Resolved' ? 'Đã xử lý' : 'Đang chờ'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    {req.status === 'Pending' && (
                                                        <button
                                                            onClick={() => {
                                                                if (confirm(`Xác nhận đã gửi lại mật khẩu qua email ${req.email}?`)) {
                                                                    resolvePasswordRequest(req.id);
                                                                }
                                                            }}
                                                            className="text-indigo-600 hover:text-indigo-900 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded"
                                                        >
                                                            Xác nhận đã gửi
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                }

                {/* WAITLIST TAB */}
                {
                    activeTab === 'waitlist' && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-200 bg-yellow-50">
                                <h2 className="text-lg font-bold text-yellow-800">Danh sách Chờ (Waiting List)</h2>
                                <p className="text-sm text-yellow-600 mt-1">
                                    Các Studio này đăng ký khi hệ thống đã đầy slot. Bạn có thể duyệt họ thủ công khi có Slot trống.
                                </p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thứ tự</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thông tin</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gói đăng ký</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {tenants.filter(t => t.isWaiting).sort((a, b) => (a.queuePosition || 0) - (b.queuePosition || 0)).map(tenant => (
                                            <tr key={tenant.id}>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="text-2xl font-bold text-gray-300">#{tenant.queuePosition}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-bold text-gray-900">{tenant.name}</div>
                                                    <div className="text-sm text-gray-500">{tenant.buyerName} - {tenant.phone}</div>
                                                    <div className="text-xs text-gray-400">{new Date(tenant.createdAt).toLocaleString()}</div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                                                        {tenant.packageTier}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <button
                                                        onClick={() => {
                                                            const confirmMsg = `Duyệt Studio "${tenant.name}" vào hoạt động ngay? \nLưu ý: Bạn nên đảm bảo còn Slot trống hoặc muốn mở thêm Slot.`;
                                                            if (confirm(confirmMsg)) {
                                                                updateTenant({ ...tenant, isWaiting: false, queuePosition: undefined, status: 'Active' });
                                                                alert("Đã duyệt thành công!");
                                                            }
                                                        }}
                                                        className="text-green-600 hover:text-green-900 bg-green-50 border border-green-200 px-3 py-1 rounded"
                                                    >
                                                        Duyệt ngay
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {tenants.filter(t => t.isWaiting).length === 0 && (
                                            <tr>
                                                <td colSpan={4} className="px-6 py-8 text-center text-gray-500">Danh sách chờ trống.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                }

            </div >

            {/* MODAL: ADD TENANT */}
            {
                isModalOpen && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
                        <div className="relative bg-white rounded-lg shadow-xl p-8 max-w-lg w-full">
                            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                                <span className="text-2xl">&times;</span>
                            </button>
                            <h3 className="text-xl font-bold text-gray-900 mb-6">Thêm Studio Mới</h3>

                            <form onSubmit={handleAddTenant} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Tên Studio (*)</label>
                                    <input type="text" required value={newTenant.name} onChange={e => setNewTenant({ ...newTenant, name: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    {/* PRICING DETAIL OVERVIEW (Inserted) */}
                                    <div className="mt-6 mb-6">
                                        <h4 className="text-sm font-bold text-gray-700 mb-3">Chi tiết Gói dịch vụ</h4>
                                        <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto border p-2 rounded bg-gray-50">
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
                                                    <div key={pkg.id} className={`p-4 rounded-lg border ${config.bg} ${config.border} shadow-sm transform scale-95 origin-top-left`}>
                                                        <div className="mb-2">
                                                            <h5 className={`text-lg font-extrabold uppercase ${config.titleColor}`}>{pkg.name}</h5>
                                                            <p className="text-xs text-gray-500 italic">{config.suggestion}</p>
                                                        </div>
                                                        <div className="mb-3">
                                                            <span className="text-xl font-bold">{pkg.monthlyPrice.toLocaleString()}</span> <span className="text-xs text-gray-500">đ/tháng</span>
                                                        </div>
                                                        <ul className="space-y-1 text-xs">
                                                            {pkg.features.slice(0, 5).map(f => {
                                                                const FEATURE_NAMES_MODAL: Record<string, string> = {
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
                                                                    <li key={f} className="flex items-start">
                                                                        <svg className={`w-3 h-3 ${config.iconColor} mr-1.5 mt-0.5`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                                                        <span className="text-gray-700">{FEATURE_NAMES_MODAL[f] || f}</span>
                                                                    </li>
                                                                );
                                                            })}
                                                            {pkg.features.length > 5 && <li className="text-[10px] text-gray-400 italic pl-5">...và {pkg.features.length - 5} tính năng khác</li>}
                                                        </ul>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Subdomain (*)</label>
                                        <div className="mt-1 flex rounded-md shadow-sm">
                                            <input type="text" required value={newTenant.subdomain} onChange={e => setNewTenant({ ...newTenant, subdomain: e.target.value })}
                                                className="flex-1 block w-full border border-gray-300 rounded-l-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm py-2 px-3"
                                                placeholder="studio1" />
                                            <span className="inline-flex items-center px-2 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 text-xs">
                                                .sspro.vn
                                            </span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Gói dịch vụ</label>
                                        <select value={newTenant.packageTier} onChange={e => setNewTenant({ ...newTenant, packageTier: e.target.value as any })}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                                            <option value="Basic">Basic (Cơ bản)</option>
                                            <option value="Pro">Pro (Nâng cao)</option>
                                            <option value="VIP">VIP (Toàn diện)</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Người đại diện</label>
                                        <input type="text" value={newTenant.buyerName} onChange={e => setNewTenant({ ...newTenant, buyerName: e.target.value })}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Số điện thoại</label>
                                        <input type="tel" value={newTenant.phone} onChange={e => setNewTenant({ ...newTenant, phone: e.target.value })}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Email Admin (*)</label>
                                    <input type="email" required value={newTenant.email} onChange={e => setNewTenant({ ...newTenant, email: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Mật khẩu khởi tạo (*)</label>
                                    <input type="text" required value={newTenant.adminPassword} onChange={e => setNewTenant({ ...newTenant, adminPassword: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                                </div>

                                <div className="pt-4 flex justify-end space-x-3">
                                    <button type="button" onClick={() => setIsModalOpen(false)}
                                        className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none">
                                        Hủy bỏ
                                    </button>
                                    <button type="submit"
                                        className="bg-indigo-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none">
                                        Tạo Studio
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default SaasDashboard;
