
import React, { useState } from 'react';
import { useSaas } from '../../contexts/SaasContext';
import { saasUtils } from '../../utils/saasUtils';
import { EyeIcon, EyeSlashIcon } from '../contracts/components/shared/Icons';
import { setCurrentTenant, migrateOldDataToTenant } from '../../utils/tenantStorage';

const SaasLogin: React.FC = () => {
    const { tenants, login, resetSuperAdminPassword } = useSaas();
    const [mode, setMode] = useState<'admin' | 'tenant'>('tenant');

    // Form States
    const [subdomain, setSubdomain] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false); // NEW

    const [error, setError] = useState('');

    // Recovery Modal
    const [isRecovering, setIsRecovering] = useState(false);
    const [recoverPhone, setRecoverPhone] = useState('');
    const [recoverEmail, setRecoverEmail] = useState(''); // NEW
    const [recoverName, setRecoverName] = useState('');
    const [recoverDomain, setRecoverDomain] = useState('');
    const { addPasswordRequest } = useSaas();

    const handleRecoverySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        addPasswordRequest({
            tenantId: 'pending', // will be matched by admin
            phone: recoverPhone,
            email: recoverEmail, // NEW
            studioName: recoverName,
            subdomain: recoverDomain
        });
        alert("Yêu cầu đã được gửi! Vui lòng kiểm tra email sau ít phút hoặc liên hệ Admin.");
        setIsRecovering(false);
    };

    const handleTenantAccess = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const tenant = tenants.find(t => t.subdomain.toLowerCase() === subdomain.toLowerCase());

        if (!tenant) {
            setError('Không tìm thấy Studio với mã miền này.');
            return;
        }

        if (tenant.status === 'Locked') {
            setError('Studio này đang bị khóa truy cập. Vui lòng liên hệ quản trị viên.');
            return;
        }

        // Validate password - accept both 'admin' and subdomain as valid usernames
        const validUsernames = ['admin', tenant.subdomain.toLowerCase(), tenant.adminUsername?.toLowerCase()].filter(Boolean);
        const isValidPassword = password === tenant.adminPassword;

        if (!isValidPassword) {
            setError('Mật khẩu không chính xác.');
            return;
        }

        // Set tenant in localStorage before redirecting
        setCurrentTenant(tenant.subdomain);

        // Migrate old data (non-prefixed keys) to this tenant's prefixed keys
        migrateOldDataToTenant(tenant.subdomain);

        // Redirect to subdomain
        const url = saasUtils.getTenantUrl(tenant.subdomain);
        console.log("Redirecting to:", url);
        window.location.href = url;
    };

    const handleAdminLogin = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (login(password)) {
            // Success - The layout will detect isAuthenticated and show Dashboard
        } else {
            setError('Mật khẩu quản trị không đúng.');
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    SS PRO SaaS Platform
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Hệ thống quản lý Studio đa điểm
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">

                    {/* Toggle Mode */}
                    <div className="flex border-b border-gray-200 mb-6">
                        <button
                            className={`flex-1 py-2 text-sm font-medium ${mode === 'tenant' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                            onClick={() => setMode('tenant')}
                        >
                            Đăng nhập Studio
                        </button>
                        <button
                            className={`flex-1 py-2 text-sm font-medium ${mode === 'admin' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                            onClick={() => setMode('admin')}
                        >
                            Super Admin
                        </button>
                    </div>

                    {mode === 'tenant' ? (
                        <form className="space-y-6" onSubmit={handleTenantAccess}>
                            <div>
                                <label htmlFor="subdomain" className="block text-sm font-medium text-gray-700">
                                    Mã Studio (Tên miền phụ)
                                </label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <input
                                        id="subdomain"
                                        type="text"
                                        required
                                        value={subdomain}
                                        onChange={(e) => setSubdomain(e.target.value)}
                                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                                        placeholder="ví dụ: studio1"
                                    />
                                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                        <span className="text-gray-500 sm:text-sm">.sspro.vn</span>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="tenant-password" className="block text-sm font-medium text-gray-700">
                                    Mật khẩu
                                </label>
                                <div className="mt-1 relative">
                                    <input
                                        id="tenant-password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm pr-10"
                                        placeholder="Mật khẩu"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                    >
                                        {showPassword ? <EyeSlashIcon className="h-5 w-5 text-gray-400" /> : <EyeIcon className="h-5 w-5 text-gray-400" />}
                                    </button>
                                </div>
                            </div>

                            {error && <div className="text-red-600 text-sm">{error}</div>}

                            <div>
                                <button
                                    type="submit"
                                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                >
                                    Truy cập Studio
                                </button>
                            </div>

                            <div className="flex items-center justify-between mt-4">
                                <div className="text-sm">
                                    <button onClick={() => setIsRecovering(true)} type="button" className="font-medium text-indigo-600 hover:text-indigo-500">
                                        Quên mật khẩu?
                                    </button>
                                </div>
                                <div className="text-sm">
                                    <a href="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
                                        Đăng ký tài khoản mới
                                    </a>
                                </div>
                            </div>
                        </form>
                    ) : (
                        <form className="space-y-6" onSubmit={handleAdminLogin}>
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                    Mật khẩu Quản trị viên
                                </label>
                                <div className="mt-1 relative">
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                                    >
                                        {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                                    </button>
                                </div>
                            </div>

                            {error && <div className="text-red-600 text-sm">{error}</div>}

                            <div>
                                <button
                                    type="submit"
                                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                                >
                                    Đăng nhập Dashboard
                                </button>
                            </div>

                            <div className="flex items-center justify-between mt-4">
                                <div className="text-sm">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (confirm("Gửi mật khẩu mới về Email quản trị (admin@sspro.vn)?")) {
                                                resetSuperAdminPassword();
                                            }
                                        }}
                                        className="font-medium text-gray-600 hover:text-gray-500"
                                    >
                                        Quên mật khẩu Super Admin?
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            {/* RECOVERY MODAL */}
            {isRecovering && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
                    <div className="relative bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
                        <button onClick={() => setIsRecovering(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                            <span className="text-2xl">&times;</span>
                        </button>
                        <h3 className="text-xl font-bold text-gray-900 mb-4">Lấy lại mật khẩu</h3>
                        <p className="text-sm text-gray-500 mb-6">Nhập thông tin xác thực, Admin sẽ kiểm tra và gửi mật khẩu mới về Gmail đăng ký của bạn.</p>

                        <form onSubmit={handleRecoverySubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Số điện thoại đăng ký</label>
                                <input type="tel" required value={recoverPhone} onChange={e => setRecoverPhone(e.target.value)}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Gmail đăng ký (Bắt buộc)</label>
                                <input type="email" required value={recoverEmail} onChange={e => setRecoverEmail(e.target.value)}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Tên Studio</label>
                                <input type="text" required value={recoverName} onChange={e => setRecoverName(e.target.value)}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Tên miền đang dùng</label>
                                <div className="mt-1 flex rounded-md shadow-sm">
                                    <input type="text" required value={recoverDomain} onChange={e => setRecoverDomain(e.target.value)}
                                        className="flex-1 block w-full border border-gray-300 rounded-l-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm py-2 px-3" />
                                    <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                                        .sspro.vn
                                    </span>
                                </div>
                            </div>
                            <div className="pt-4">
                                <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
                                    Gửi yêu cầu
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SaasLogin;
