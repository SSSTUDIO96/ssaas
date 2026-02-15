
import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { HomeIcon, EyeIcon, EyeSlashIcon, UserIcon, LockClosedIcon } from '../contracts/components/shared/Icons';
import { usePersonnel } from '../../contexts/AppContext';

// --- Forgot Password Modal ---
const ForgotPasswordModal: React.FC<{ isOpen: boolean; onClose: () => void; }> = ({ isOpen, onClose }) => {
    const [username, setUsername] = useState('');
    const { addPasswordRequest, staffList } = usePersonnel();
    const [submitted, setSubmitted] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const userExists = staffList.find(s => s.account?.username.toLowerCase() === username.toLowerCase());

        if (userExists) {
            addPasswordRequest({
                username: username,
                staffName: userExists.name
            });
            setSubmitted(true);
        } else {
            alert("Không tìm thấy tên đăng nhập này trong hệ thống.");
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-[100] flex justify-center items-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6 relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">&times;</button>

                {!submitted ? (
                    <>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Quên mật khẩu?</h3>
                        <p className="text-sm text-gray-500 mb-4">Nhập tên đăng nhập để gửi yêu cầu cấp lại mật khẩu tới quản lý.</p>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tên đăng nhập</label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={e => setUsername(e.target.value)}
                                    className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    required
                                    placeholder="Ví dụ: chiennt"
                                />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300">Hủy</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 font-medium">Gửi yêu cầu</button>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="text-center py-4">
                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white">Đã gửi yêu cầu</h3>
                        <p className="text-sm text-gray-500 mt-2">Vui lòng chờ Giám đốc phê duyệt. Mật khẩu mới sẽ được thông báo sau.</p>
                        <button onClick={onClose} className="mt-6 px-6 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 text-gray-800 dark:text-white rounded-md text-sm font-medium">Đóng</button>
                    </div>
                )}
            </div>
        </div>
    );
};

interface LoginProps {
    onBack?: () => void;
}

const Login: React.FC<LoginProps> = ({ onBack }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const [isForgotOpen, setIsForgotOpen] = useState(false);



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await performLogin(username, password);
    };

    const performLogin = async (u: string, p: string) => {
        setError('');
        setIsLoading(true);
        try {
            const success = await login(u, p);
            if (!success) {
                setError('Tên đăng nhập hoặc mật khẩu không đúng.');
                setIsLoading(false);
            }
            // On success: AuthContext sets user + increments authVersion
            // AppProviderWithKey re-mounts AppProvider automatically — no reload needed
        } catch (err) {
            setError('Đã xảy ra lỗi. Vui lòng thử lại.');
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 bg-[url('https://images.unsplash.com/photo-1519741497674-611481863552?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80')] bg-cover bg-center">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>
            <ForgotPasswordModal isOpen={isForgotOpen} onClose={() => setIsForgotOpen(false)} />

            <div className="flex flex-col md:flex-row gap-6 relative z-10 w-full max-w-md transition-all duration-300">
                {/* LOGIN FORM */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full md:w-96 p-8 relative overflow-hidden flex-shrink-0 mx-auto transition-all">
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[var(--color-accent-500)] to-purple-600"></div>

                    {/* Home Button */}
                    {onBack && (
                        <button
                            onClick={onBack}
                            className="absolute left-4 top-4 text-xs font-medium text-gray-500 hover:text-[var(--color-accent-600)] flex items-center gap-1 transition-colors z-20"
                        >
                            <HomeIcon className="h-4 w-4" />
                            Trang chủ
                        </button>
                    )}

                    <div className="text-center mb-8 relative mt-4">
                        <div className="w-20 h-20 bg-[var(--color-accent-50)] rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
                            <img src="https://ui-avatars.com/api/?name=SS+Pro&background=random" alt="Logo" className="w-12 h-12 object-contain rounded-full" />
                        </div>
                        <h1 className="text-3xl font-bold text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)] mb-1">
                            SS PRO APP
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                            Hệ thống Quản lý Studio
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5 ml-1">
                                Tên đăng nhập
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[var(--color-accent-500)] transition-colors">
                                    <UserIcon className="h-5 w-5" />
                                </div>
                                <input
                                    type="text"
                                    name="username"
                                    autoComplete="username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="block w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-[var(--color-accent-500)] focus:border-transparent outline-none transition-all font-medium placeholder-gray-400"
                                    placeholder="Nhập username..."
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5 ml-1">
                                Mật khẩu
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[var(--color-accent-500)] transition-colors">
                                    <LockClosedIcon className="h-5 w-5" />
                                </div>
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white focus:ring-2 focus:ring-[var(--color-accent-500)] focus:border-transparent outline-none transition-all font-medium placeholder-gray-400"
                                    placeholder="••••••••"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                                </button>
                            </div>
                            <div className="text-right mt-2">
                                <button type="button" onClick={() => setIsForgotOpen(true)} className="text-xs font-bold text-[var(--color-accent-600)] hover:text-[var(--color-accent-700)] hover:underline transition-colors">
                                    Quên mật khẩu?
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 text-sm font-medium text-center animate-shake border border-red-100 dark:border-red-800 flex items-center justify-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-3.5 px-4 bg-gradient-to-r from-[var(--color-accent-600)] to-purple-600 hover:from-[var(--color-accent-700)] hover:to-purple-700 text-white font-bold rounded-xl shadow-lg shadow-[var(--color-accent-500)]/30 transform transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isLoading ? 'Đang xử lý...' : 'Đăng Nhập Ngay'}
                        </button>
                    </form>

                </div>
            </div>
        </div>
    );
};

export default Login;
